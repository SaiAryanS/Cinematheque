import asyncio

import httpx
import pytest
from main import create_app
from models import Genre
from service import Cache

SECRET = "private-test-value"


@pytest.fixture
def run(monkeypatch):
    def call(paths, handler=None, mode="live", token=SECRET):
        monkeypatch.setenv("CATALOGUE_MODE", mode)
        monkeypatch.setenv("TMDB_READ_ACCESS_TOKEN", token)
        app = create_app(
            httpx.MockTransport(handler or (lambda _: httpx.Response(401)))
        )

        async def requests():
            async with (
                app.router.lifespan_context(app),
                httpx.AsyncClient(
                    transport=httpx.ASGITransport(app=app), base_url="http://test/api/"
                ) as c,
            ):
                return [await c.get(p) for p in paths]

        responses = asyncio.run(requests())
        assert all(SECRET not in r.text for r in responses)
        return responses

    return call


@pytest.mark.parametrize(
    "path",
    [
        "films/-1",
        "films/0",
        "films/x",
        "films/999999999999",
        "films?query=ab&sort=title",
        "films?language=xx",
        "films?genre=123",
        "films?year=1700",
        "films?page=501",
        "films?sort=foo",
        "films?query=%20",
        "films?url=https://example.com",
    ],
)
def test_invalid(run, path):
    assert run([path], mode="fixture")[0].status_code == 422


def test_fixture(run):
    a, b, c, d, e, f = run(
        [
            "status",
            "films?query=రైలు",
            "films?language=ko&genre=9648",
            "films?page=2",
            "films/12",
            "films?sort=oldest",
        ],
        mode="fixture",
    )
    assert a.json()["mode"] == "fixture"
    assert b.json()["films"][0]["id"] == 3
    assert c.json()["total"] == 1
    assert len(d.json()["films"]) == 4
    assert e.json()["poster"] is None
    assert f.json()["films"][0]["year"] == 1958


def test_detail_and_cache(run):
    calls = []

    def handler(request):
        calls.append(request)
        return httpx.Response(
            200,
            json={
                "id": 7,
                "title": "A",
                "release_date": "",
                "runtime": 0,
                "poster_path": "https://bad",
                "vote_count": 0,
                "credits": {"crew": [{"job": "Director", "name": "J"}]},
                "videos": {
                    "results": [
                        {"site": "YouTube", "key": "bad", "type": "Trailer"},
                        {
                            "site": "YouTube",
                            "key": "12345678901",
                            "type": "Trailer",
                            "official": True,
                        },
                    ]
                },
                "recommendations": {"results": [{"id": 8, "original_title": "冬"}]},
            },
        )

    a, b = run(["films/7", "films/7"], handler)
    assert len(calls) == 1 and calls[0].headers["authorization"] == "Bearer " + SECRET
    assert calls[0].url.params["append_to_response"] == "credits,videos,recommendations"
    data = a.json()
    assert data == b.json() and data["crew"][0]["name"] == "J"
    assert data["year"] is data["poster"] is data["runtime"] is data["rating"] is None
    assert data["related"][0]["title"] == "冬" and len(data["trailers"]) == 1


@pytest.mark.parametrize(
    "status,expected,count",
    [
        (401, 503, 2),
        (403, 503, 2),
        (429, 429, 1),
        (504, 502, 4),
        (404, 404, 2),
        (0, 504, 4),
    ],
)
def test_failures(run, status, expected, count, caplog):
    calls = []

    def handler(request):
        calls.append(request)
        if not status:
            raise httpx.ReadTimeout(SECRET)
        return httpx.Response(status, text=SECRET)

    a, b = run(["films", "films"], handler)
    assert a.status_code == b.status_code == expected
    assert len(calls) == count and SECRET not in caplog.text


def test_missing_token(run):
    status, result = run(["status", "films"], token="")
    assert status.json() == {"mode": "live", "configured": False}
    assert result.status_code == 503


def test_search_discovery(run):
    requests = []

    def handler(request):
        requests.append(request.url)
        path = request.url.path
        return httpx.Response(
            200,
            json={
                "/3/configuration": {
                    "images": {
                        "secure_base_url": "https://image.tmdb.org/t/p/",
                        "poster_sizes": ["w500", "original"],
                        "backdrop_sizes": ["w780", "original", "bogus"],
                    }
                },
                "/3/configuration/languages": [
                    {"iso_639_1": "te", "english_name": "Telugu"}
                ],
                "/3/genre/movie/list": {"genres": [{"id": 18, "name": "Drama"}]},
            }.get(
                path,
                {
                    "page": 1,
                    "total_pages": 999,
                    "total_results": 21000,
                    "results": [
                        {"id": 3, "title": "Film", "release_date": "2001-01-02"}
                    ],
                },
            ),
        )

    a, b, c = run(
        [
            "catalogue",
            "films?genre=18&language=te&sort=title",
            "films?query=film&year=2001",
        ],
        handler,
    )
    assert a.json()["images"]["posters"] == ["w500"]
    assert a.json()["images"]["backdrops"] == ["w780", "original"]
    assert b.json()["pages"] == 500 and c.json()["films"][0]["year"] == 2001
    assert len(requests) == 5 and requests[-2].params["with_original_language"] == "te"
    assert (
        requests[-1].path == "/3/search/movie"
        and requests[-1].params["primary_release_year"] == "2001"
    )


def test_ttl_and_capacity():
    now = [0]
    cache = Cache(limit=1, clock=lambda: now[0])

    async def load():
        return Genre(id=now[0], name="test")

    def read(k):
        return asyncio.run(cache.get(k, 5, load)).id

    assert read("a") == 0
    now[0] = 2
    assert read("a") == 0 and read("b") == read("a") == 2
    now[0] = 8
    assert read("a") == 8


def test_exhibition_records(run):
    calls = []
    active = peak = 0

    async def upstream(request):
        nonlocal active, peak
        movie = int(request.url.path.split("/")[-1])
        calls.append(movie)
        assert "append_to_response" not in request.url.params
        active += 1
        peak = max(peak, active)
        await asyncio.sleep(0.01)
        active -= 1
        if movie == 207:
            return httpx.Response(404)
        return httpx.Response(
            200, json={"id": movie, "title": "Example", "poster_path": "/p.jpg"}
        )

    path = "exhibitions/the-human-condition"
    bad, first, second = run(["exhibitions/123", path, path], upstream)
    assert bad.status_code == 404
    assert len(first.json()) == 6
    assert first.json() == second.json()
    assert first.json()[0]["poster"] == {"path": "/p.jpg"}
    assert len(calls) == 8 and calls.count(207) == 2 and 489 not in calls
    assert peak == 3
    assert run([path], token="")[0].status_code == 503


def test_offline_selections(run):
    rows, film = run(["exhibitions/love-loss", "films/441717"], mode="fixture")
    assert len(rows.json()) == 7
    assert film.json()["title"] == "96"
    assert film.json()["poster"] is None
