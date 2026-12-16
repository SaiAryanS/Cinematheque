"""Only museum selections can be resolved as a group."""

import asyncio
import json
from pathlib import Path

from models import Summary
from service import Failure

_manifest = (
    Path(__file__).resolve().parents[1] / "src/features/museum/exhibitions/films.json"
)
selections = json.loads(_manifest.read_text(encoding="utf-8"))
records = {
    row["id"]: Summary(**row)
    for selection in selections.values()
    for row in selection.values()
}


async def chapter_films(service, slug: str) -> list[Summary]:
    if slug not in selections:
        raise Failure(404, "missing", "Exhibition not found.")
    # Panoramic exhibits use the cached film detail endpoint.
    ids = [
        r["id"] for key, r in selections[slug].items() if key not in {"featured", "closing"}
    ]
    # Keep successful records when just one upstream title is unavailable.
    results = await asyncio.gather(
        *(service.selection(i) for i in ids), return_exceptions=True
    )
    films = [r for i, r in zip(ids, results) if isinstance(r, Summary) and r.id == i]
    if not films:
        for result in results:
            if isinstance(result, Failure):
                raise result
        raise Failure(502, "response", "Film records are unavailable.")
    return films
