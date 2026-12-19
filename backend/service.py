import asyncio
import re
from collections import OrderedDict
from collections.abc import Awaitable, Callable
from datetime import date
from time import monotonic
from typing import Any

import httpx
from models import (
    Catalogue,
    Country,
    Credit,
    DirectedFilm,
    Discovery,
    Film,
    FilmImages,
    Filters,
    Genre,
    Images,
    Language,
    MovieImage,
    People,
    Person,
    Profile,
    Results,
    Summary,
    Video,
)
from pydantic import BaseModel


class Failure(Exception):
    def __init__(self, status: int, code: str, message: str):
        self.status, self.code, self.message = status, code, message


class Cache:
    """LRU with per-entry expiration and a maximum serialized entry size."""

    def __init__(self, limit=128, clock=monotonic):
        self.entries = OrderedDict()
        self.limit = limit
        self.clock = clock

    def find_summary(self, film_id: int) -> Summary | None:
        now = self.clock()
        for expires, value in reversed(self.entries.values()):
            if expires <= now:
                continue
            if isinstance(value, Summary) and value.id == film_id:
                return value
            if isinstance(value, (Film, Results, Profile)):
                rows = value.related if isinstance(value, Film) else value.films
                for row in rows:
                    if row.id == film_id:
                        return row
        return None

    async def get[T: BaseModel](
        self, key: str, ttl: int, load: Callable[[], Awaitable[T]]
    ) -> T:
        entry = self.entries.get(key)
        if entry and entry[0] > self.clock():
            self.entries.move_to_end(key)
            return entry[1]
        result = await load()
        if len(result.model_dump_json().encode()) <= 128 * 1024:
            self.entries[key] = (self.clock() + ttl, result)
            if len(self.entries) > self.limit:
                self.entries.popitem(last=False)
        return result


def image(path: str | None) -> MovieImage | None:
    if path and re.fullmatch(r"/[A-Za-z0-9_-]+\.(jpg|png|webp)", path):
        return MovieImage(path=path)
    return None


def summary(row: dict) -> Summary:
    try:
        year = date.fromisoformat(row.get("release_date") or "").year
    except ValueError:
        year = None
    return Summary(
        id=row["id"],
        title=row.get("title") or row.get("original_title") or "Untitled",
        original=row.get("original_title") or None,
        year=year,
        language=row.get("original_language"),
        poster=image(row.get("poster_path")),
    )


def details(row: dict) -> Film:
    credits = row.get("credits") or {}
    jobs = {
        "Director",
        "Writer",
        "Screenplay",
        "Story",
        "Director of Photography",
        "Original Music Composer",
    }
    trailers = []
    for v in (row.get("videos") or {}).get("results") or []:
        pattern = {"YouTube": r"[\w-]{11}", "Vimeo": r"[0-9]{1,15}"}.get(v.get("site"))
        if (
            pattern
            and v.get("type") == "Trailer"
            and re.fullmatch(pattern, v.get("key") or "", re.ASCII)
        ):
            trailers.append(
                Video(site=v["site"], key=v["key"], official=bool(v.get("official")))
            )
    base = summary(row)
    return Film(
        **base.model_dump(),
        keywords=[
            k["name"] for k in (row.get("keywords") or {}).get("keywords") or []
            if k.get("name")
        ],
        releaseDate=date.fromisoformat(row["release_date"]).isoformat() if base.year else None,
        alternateTitles=list(dict.fromkeys(
            item["title"] for item in (row.get("alternative_titles") or {}).get("titles") or []
            if item.get("title")
        )),
        backdrop=image(row.get("backdrop_path")),
        runtime=row.get("runtime") or None,
        synopsis=row.get("overview") or None,
        rating=row.get("vote_average") if row.get("vote_count") else None,
        votes=row.get("vote_count"),
        genres=[Genre(**g) for g in row.get("genres") or []],
        countries=[
            Country(code=c["iso_3166_1"], name=c["name"])
            for c in row.get("production_countries") or []
            if c.get("name")
        ],
        cast=[
            Credit(id=c.get("id"), name=c["name"], role=c.get("character"))
            for c in (credits.get("cast") or [])[:10]
            if c.get("name")
        ],
        crew=[
            Credit(id=c.get("id"), name=c["name"], role=c["job"])
            for c in credits.get("crew") or []
            if c.get("name") and c.get("job") in jobs
        ],
        trailers=sorted(trailers, key=lambda t: not t.official),
        related=[
            summary(r)
            for r in ((row.get("recommendations") or {}).get("results") or [])[:5]
        ],
    )


class TMDB:
    def __init__(self, client: httpx.AsyncClient, token: str):
        self.client = client
        self._token = token
        self.cache = Cache()
        self.selection_slots = asyncio.Semaphore(3)
        self.cooldown = 0.0

    async def _request(self, route: str, **params) -> Any:
        if not self._token:
            raise Failure(503, "configuration", "TMDB access is not configured.")
        for attempt in range(2):
            if monotonic() < self.cooldown:
                raise Failure(
                    429, "rate_limit", "TMDB is busy. Please try again later."
                )
            try:
                response = await self.client.get(
                    "https://api.themoviedb.org/3/" + route,
                    params=params,
                    headers={"Authorization": "Bearer " + self._token},
                )
            except httpx.TransportError:
                if attempt:
                    raise Failure(
                        504, "connection", "Could not reach TMDB. Please try again."
                    ) from None
            else:
                status = response.status_code
                if status == 200:
                    return response.json()
                if status in (401, 403):
                    raise Failure(503, "authentication", "TMDB access was declined.")
                if status == 404:
                    raise Failure(404, "missing", "Film not found.")
                if status == 429:
                    delay = response.headers.get("Retry-After", "")
                    self.cooldown = monotonic() + (
                        max(1, int(delay)) if re.fullmatch(r"\d{1,6}", delay) else 30
                    )
                    raise Failure(
                        429, "rate_limit", "TMDB is busy. Please try again later."
                    )
                if attempt or status not in (502, 503, 504):
                    raise Failure(
                        502, "upstream", "TMDB could not complete this request."
                    )
            await asyncio.sleep(0.2)

    async def catalogue(self) -> Catalogue:
        async def load():
            genres, languages, config = await asyncio.gather(
                self._request("genre/movie/list"),
                self._request("configuration/languages"),
                self._request("configuration"),
            )
            images = config["images"]
            if images["secure_base_url"] != "https://image.tmdb.org/t/p/":
                raise ValueError("Image origin")

            def widths(key):
                return [s for s in images[key] if re.fullmatch(r"w[0-9]{2,4}", s)]

            return Catalogue(
                genres=genres["genres"],
                languages=[
                    Language(code=l["iso_639_1"], name=l["english_name"])
                    for l in languages
                    if l.get("english_name")
                    and re.fullmatch("[a-z]{2}", l.get("iso_639_1") or "")
                ],
                images=Images(
                    base=images["secure_base_url"],
                    posters=widths("poster_sizes"),
                    backdrops=widths("backdrop_sizes")
                    + (["original"] if "original" in images["backdrop_sizes"] else []),
                ),
            )

        return await self.cache.get("metadata", 86400, load)

    async def films(self, filters: Filters) -> Results:
        async def load():
            args = {"page": filters.page, "include_adult": "false", "language": "en-US"}
            if filters.year:
                args["primary_release_year"] = filters.year
            if filters.query:
                data = await self._request("search/movie", query=filters.query, **args)
            else:
                if filters.language:
                    args["with_original_language"] = filters.language
                if filters.genre:
                    args["with_genres"] = filters.genre
                sort = {
                    "newest": "primary_release_date.desc",
                    "oldest": "primary_release_date.asc",
                    "title": "title.asc",
                    "popular": "popularity.desc",
                }[filters.sort or "popular"]
                data = await self._request("discover/movie", sort_by=sort, **args)
            return Results(
                page=data["page"],
                pages=min(500, data["total_pages"]),
                total=data["total_results"],
                films=[summary(r) for r in data["results"]],
            )

        return await self.cache.get(filters.model_dump_json(), 300, load)

    async def discovery(self, f: Discovery) -> Results:
        async def load():
            common = {"language": "en-US", "page": f.page}
            if f.movie:
                data = await self._request(f"movie/{f.movie}/{f.feed}", **common)
            else:
                args = {
                    "with_genres": f.genre,
                    "with_original_language": f.language,
                    "with_origin_country": f.country,
                    "with_cast": f.cast,
                    "with_crew": f.crew,
                    "primary_release_date.gte": f"{f.start}-01-01" if f.start else None,
                    "primary_release_date.lte": f"{f.end}-12-31" if f.end else None,
                    "with_runtime.gte": f.minimum,
                    "with_runtime.lte": f.maximum,
                    "sort_by": "vote_average.desc" if f.rated else "popularity.desc",
                    "vote_count.gte": 60 if f.rated else None,
                    "include_adult": "false",
                    "include_video": "false",
                }
                if f.keyword:
                    matches = await self._request("search/keyword", query=f.keyword, page=1)
                    exact = next((k for k in matches["results"]
                                  if k["name"].casefold() == f.keyword.casefold()), None)
                    if not exact:
                        return Results(page=f.page, pages=0, total=0, films=[])
                    args["with_keywords"] = exact["id"]
                data = await self._request(
                    "discover/movie", **common,
                    **{k: v for k, v in args.items() if v is not None},
                )
            return Results(
                page=f.page, pages=min(4, data["total_pages"]), total=data["total_results"],
                films=[summary(r) for r in data["results"][:20] if not r.get("adult")],
            )

        return await self.cache.get("discovery:" + f.model_dump_json(), 600, load)

    async def images(self, film_id: int) -> FilmImages:
        async def load():
            data = await self._request(f"movie/{film_id}/images")
            if data.get("id") != film_id:
                raise ValueError("Mismatched artwork")

            def choices(kind):
                paths = dict.fromkeys(row.get("file_path") for row in data.get(kind) or [])
                return [item for path in paths if (item := image(path))][:16]

            return FilmImages(backdrops=choices("backdrops"), posters=choices("posters"))

        return await self.cache.get(f"images/{film_id}", 1800, load)

    async def film(self, film_id: int) -> Film:
        async def load():
            return details(
                await self._request(
                    f"movie/{film_id}",
                    language="en-US",
                    append_to_response="credits,videos,recommendations,alternative_titles,keywords",
                )
            )

        return await self.cache.get(str(film_id), 1800, load)

    async def selection(self, film_id: int) -> Summary:
        async with self.selection_slots:
            if cached := self.cache.find_summary(film_id):
                return cached

            async def load():
                row = await self._request(f"movie/{film_id}", language="en-US")
                if row["id"] != film_id:
                    raise ValueError("Mismatched film")
                return summary(row)

            return await self.cache.get(f"summary/{film_id}", 1800, load)

    async def people(self, query: str, page: int) -> People:
        async def load():
            data = await self._request(
                "search/person",
                query=query,
                page=page,
                language="en-US",
                include_adult="false",
            )
            return People(
                results=[
                    person(r)
                    for r in data["results"]
                    if r.get("id") and r.get("name") and not r.get("adult")
                ],
                pages=min(data["total_pages"], 500),
            )

        return await self.cache.get(f"people/{page}/{query}", 300, load)

    async def profile(self, person_id: int) -> Profile:
        async def load():
            data = await self._request(
                f"person/{person_id}",
                language="en-US",
                append_to_response="movie_credits",
            )
            if data["id"] != person_id:
                raise ValueError("Mismatched person")
            films = {}
            for row in data["movie_credits"]["crew"]:
                movie = row.get("id")
                if row.get("job") != "Director" or not movie or movie in films:
                    continue
                films[movie] = DirectedFilm(
                    **summary(row).model_dump(),
                    backdrop=image(row.get("backdrop_path")),
                )
            return Profile(
                **person(data).model_dump(),
                birthday=data.get("birthday"),
                deathday=data.get("deathday"),
                birthplace=data.get("place_of_birth"),
                films=list(films.values()),
            )

        return await self.cache.get(f"person/{person_id}", 1800, load)


def person(row: dict) -> Person:
    return Person(
        id=row["id"],
        name=row.get("name") or "Unknown filmmaker",
        portrait=image(row.get("profile_path")),
        department=row.get("known_for_department"),
    )
