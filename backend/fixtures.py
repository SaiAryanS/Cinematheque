"""Fictional browsing records plus title-only exhibition references."""

from exhibitions import records
from models import (
    Catalogue,
    Country,
    Credit,
    Film,
    Filters,
    Genre,
    Images,
    Language,
    MovieImage,
    Results,
    Summary,
)
from service import Failure

LANGUAGES = {
    "en": "English",
    "hi": "Hindi",
    "te": "Telugu",
    "ta": "Tamil",
    "ml": "Malayalam",
    "kn": "Kannada",
    "ko": "Korean",
    "ja": "Japanese",
    "fr": "French",
    "it": "Italian",
    "es": "Spanish",
}
GENRES = {18: "Drama", 10749: "Romance", 9648: "Mystery", 99: "Documentary"}
ROWS = [
    (
        "The Last Screening",
        "La dernière séance",
        "fr",
        "FR",
        "France",
        1964,
        18,
        "spectator",
        "On the last night of a neighbourhood cinema, a ticket seller takes her usual seat. The film begins with a street she recognises and a face she has spent twenty years trying to forget.",
    ),
    (
        "A City of Rain",
        "비의 도시",
        "ko",
        "KR",
        "South Korea",
        2019,
        9648,
        "plaza",
        "An architect maps a series of walks left behind in a stranger’s notebook. Every route ends at the same empty square.",
    ),
    (
        "Until the Train Leaves",
        "రైలు బయలుదేరే వరకు",
        "te",
        "IN",
        "India",
        1986,
        10749,
        "platform",
        "Two childhood friends have the length of a station stop to decide where they will spend the rest of their lives.",
    ),
    (
        "Light, Interrupted",
        "光の切れ間",
        "ja",
        "JP",
        "Japan",
        1972,
        99,
        "studio",
        "An empty studio becomes a sundial as a camera crew waits for a single minute of light.",
    ),
    (
        "Night Operator",
        "रात का ऑपरेटर",
        "hi",
        "IN",
        "India",
        1997,
        9648,
        "projectionist",
        "In a projection booth above a crowded street, a man discovers a missing reel.",
    ),
    (
        "The Empty Hall",
        "வெற்று அரங்கம்",
        "ta",
        "IN",
        "India",
        2008,
        18,
        "auditorium",
        "An usher rehearses a speech for the audience that never arrived.",
    ),
    (
        "Between Stations",
        "നിലയങ്ങൾക്കിടയിൽ",
        "ml",
        "IN",
        "India",
        2022,
        10749,
        "platform",
        "A journey along the coast brings two former neighbours together again.",
    ),
    (
        "A Second Shadow",
        "ಎರಡನೇ ನೆರಳು",
        "kn",
        "IN",
        "India",
        2011,
        18,
        "plaza",
        "Two brothers return to the office their father left them.",
    ),
    (
        "The Camera Room",
        "La stanza della camera",
        "it",
        "IT",
        "Italy",
        1958,
        99,
        "studio",
        "Three generations of technicians open their workshop for one afternoon.",
    ),
    (
        "Windows at Dawn",
        "Ventanas al amanecer",
        "es",
        "MX",
        "Mexico",
        1979,
        18,
        "spectator",
        "A photographer retraces the route of her first assignment.",
    ),
    (
        "After the Credits",
        None,
        "en",
        "GB",
        "United Kingdom",
        2016,
        99,
        "projectionist",
        "The unseen work of a small cinema begins when the lights come up.",
    ),
    ("Untitled Study", None, "en", None, None, None, 18, None, None),
]


def record(index: int) -> Film:
    title, original, lang, code, country, year, genre, asset, synopsis = ROWS[index]
    art = MovieImage(path=asset) if asset else None
    return Film(
        id=index + 1,
        title=title,
        original=original,
        language=lang,
        year=year,
        poster=art,
        backdrop=art,
        genres=[Genre(id=genre, name=GENRES[genre])],
        synopsis=synopsis,
        runtime=92 + index if year else None,
        countries=[Country(code=code, name=country)] if country else [],
        cast=[
            Credit(name="Lise Marot", role="Jeanne"),
            Credit(name="Noé Lebel", role="Luc"),
        ]
        if index == 0
        else [],
        crew=[
            Credit(name="Ana Vallon", role="Director"),
            Credit(name="Camille Roux", role="Screenplay"),
            Credit(name="Jules Breton", role="Director of Photography"),
        ]
        if index == 0
        else [],
    )


class Fixtures:
    async def catalogue(self) -> Catalogue:
        return Catalogue(
            genres=[Genre(id=i, name=n) for i, n in GENRES.items()],
            languages=[Language(code=c, name=n) for c, n in LANGUAGES.items()],
            images=Images(),
        )

    async def films(self, filters: Filters) -> Results:
        films = [record(i) for i in range(len(ROWS))]
        query = (filters.query or "").casefold()
        matches = [
            film
            for film in films
            if (not filters.genre or filters.genre == film.genres[0].id)
            and (not filters.year or filters.year == film.year)
            and (not filters.language or filters.language == film.language)
            and any(query in t.casefold() for t in [film.title, film.original or ""])
        ]
        if filters.sort == "title":
            matches.sort(key=lambda f: f.title)
        if filters.sort in ("oldest", "newest"):
            sign = 1 if filters.sort == "oldest" else -1
            matches.sort(key=lambda f: (f.year is None, sign * (f.year or 0)))
        start = (filters.page - 1) * 8
        return Results(
            page=filters.page,
            pages=(len(matches) + 7) // 8,
            total=len(matches),
            films=matches[start : start + 8],
        )

    async def selection(self, film_id: int) -> Summary:
        return records[film_id]

    async def film(self, film_id: int) -> Film:
        if film_id in records:
            return Film(**records[film_id].model_dump())
        if film_id > len(ROWS):
            raise Failure(404, "missing", "Film not found.")
        film = record(film_id - 1)
        film.related = [
            Summary(**record((film_id + i) % len(ROWS)).model_dump()) for i in range(4)
        ]
        return film
