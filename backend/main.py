import os
from contextlib import asynccontextmanager
from typing import Annotated

import httpx
from exhibitions import chapter_films
from fastapi import FastAPI, Path, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fixtures import Fixtures
from models import ApiError, Catalogue, Film, Filters, Results, Summary
from service import TMDB, Failure


def create_app(transport=None):
    fixture = os.getenv("CATALOGUE_MODE") == "fixture"
    token = "" if fixture else os.getenv("TMDB_READ_ACCESS_TOKEN", "").strip()

    @asynccontextmanager
    async def lifespan(app):
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(8, connect=3),
            transport=transport,
            follow_redirects=False,
            trust_env=False,
        ) as client:
            app.state.service = Fixtures() if fixture else TMDB(client, token)
            yield

    app = FastAPI(lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
        allow_methods=["GET"],
    )

    @app.exception_handler(Failure)
    async def failure(request: Request, exc: Failure):
        return JSONResponse(
            ApiError(code=exc.code, message=exc.message).model_dump(),
            status_code=exc.status,
        )

    @app.exception_handler(RequestValidationError)
    async def invalid(request, exc):
        return await failure(
            request, Failure(422, "invalid", "Check the film identifier or filters.")
        )

    @app.middleware("http")
    async def safe_response(request: Request, call_next):
        try:
            response = await call_next(request)
        except Exception:  # noqa: BLE001 - redact all unexpected upstream failures
            # Never log or forward response bodies, headers, or client exceptions.
            response = await failure(
                request,
                Failure(502, "response", "The catalogue response was unavailable."),
            )
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/api/health")
    async def health():
        return {"status": "ok"}

    @app.get("/api/status")
    async def status():
        return {
            "mode": "fixture" if fixture else "live",
            "configured": fixture or bool(token),
        }

    @app.get("/api/catalogue")
    async def catalogue() -> Catalogue:
        return await app.state.service.catalogue()

    @app.get("/api/exhibitions/{slug}")
    async def exhibition(slug: str) -> list[Summary]:
        return await chapter_films(app.state.service, slug)

    @app.get("/api/films")
    async def films(filters: Annotated[Filters, Query()]) -> Results:
        if filters.genre or filters.language:
            meta = await catalogue()
            if (filters.genre and filters.genre not in {g.id for g in meta.genres}) or (
                filters.language
                and filters.language not in {l.code for l in meta.languages}
            ):
                raise Failure(422, "invalid", "Unknown genre or language.")
        return await app.state.service.films(filters)

    @app.get("/api/films/{film_id}")
    async def film(film_id: Annotated[int, Path(gt=0, le=2147483647)]) -> Film:
        return await app.state.service.film(film_id)

    return app


app = create_app()
