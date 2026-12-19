# Film Archive integration

Reviewed 17 December 2026 against the official [v3 OpenAPI document](https://developer.themoviedb.org/openapi/tmdb-api.json), developer guides and API terms. The adapter has been tested against simulated upstream responses. Credentialed requests through Vite returned HTTP 200 for metadata, discovery, title search and one film detail. Live archive and exhibition artwork reviewed locally.

## Run locally

Use Node 26 and npm 11 for the frontend, Python 3.13 for the backend. Python 3.12+ syntax is required. Run commands from the project root. The lock was resolved on macOS with Python 3.13.18. Use either setup below.

```sh
uv venv backend/.venv --python 3.13
uv pip sync --python backend/.venv/bin/python backend/requirements.txt
```

Alternatively, with Python 3.13 on PATH, use `python3.13 -m venv backend/.venv` followed by `backend/.venv/bin/python -m pip install -r backend/requirements.txt`. Update the lock deliberately with `cd backend && uv pip compile requirements.in -o requirements.txt`.

In one terminal, start the explicit fixture backend.

```sh
CATALOGUE_MODE=fixture backend/.venv/bin/python -m uvicorn main:app --app-dir backend --no-access-log
```

In another, run `npm ci` for a fresh checkout, then `npm run dev`. Open [the archive](http://127.0.0.1:5173/films). The two-page local catalogue has 12 fictional records, 11 languages and eight results per page. Try /films/1 for credits, /films/12 for incomplete data, or search for రైలు. Fixture artwork uses original museum studies. No live data or trailer is implied.

## Switch to TMDB

1. Review the [API terms](https://www.themoviedb.org/api-terms-of-use) and obtain an API Read Access Token from [account settings](https://www.themoviedb.org/settings/api). Use [application Bearer authentication](https://developer.themoviedb.org/docs/authentication-application).
2. Stop the fixture server. Copy backend/.env.example to backend/.env once, set its permissions to owner-only, set CATALOGUE_MODE to live, and populate TMDB_READ_ACCESS_TOKEN privately. Never prefix it with VITE_, commit it, or put it in a URL. The backend reads process environment variables. With uv, load the file for the backend process only.

```sh
uv run --no-project --python backend/.venv/bin/python --env-file backend/.env python -m uvicorn main:app --app-dir backend --no-access-log
```

Alternatively inject the variables through a local secret manager and run the same Python module directly. Only the exact value `fixture` selects sample data. An unset mode defaults to live. A missing token returns a configuration error. Refresh the frontend after changing modes. Never treat status.configured as proof of authentication. Smoke-test metadata, one discovery page, one title search and one returned film ID, then check image and credit display. There is no fallback on upstream failure.

## Application GET endpoints

Vite proxies /api to 127.0.0.1:8000 during development and preview. The backend permits GET from http://127.0.0.1:5173 and http://localhost:5173. OpenAPI is available locally at /docs on the API server.

| Path                    | Result and parameters                                                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| /api/exhibitions/{slug} | Chapter summaries for an approved exhibition. Unknown slugs return 404.                                                                                               |
| /api/health             | Process status only                                                                                                                                                   |
| /api/status             | mode and configured boolean, no credentials                                                                                                                           |
| /api/catalogue          | Genre IDs and names, original language codes and names, HTTPS image base and supported poster/backdrop widths                                                         |
| /api/films              | page (1–500), year (1870–2100), genre ID, language code and sort (popular, newest, oldest or title). Returns page, pages, total and films.                            |
| /api/films?query=…      | Title search up to 100 characters with optional page and year. Rejects discovery-only controls.                                                                       |
| /api/films/{id}         | Positive integer up to 2147483647. Summary plus backdrop, runtime, genres, production countries, synopsis, rating, votes, cast, crew, trailers and related summaries. |

See backend/models.py and src/types/films.ts. A summary has id, title, original, year, language and poster. Images carry a path. Missing values remain nullable, arrays can be empty. Credits contain name and role. Trailers carry site, key and official status. No raw upstream payload is sent to clients. Errors use code and message. Invalid inputs return 422, missing resources 404, throttling 429, configuration and authentication failures 503, connection failures 504 and invalid or unavailable upstream responses 502.

## Upstream mapping

- [Discover](https://developer.themoviedb.org/reference/discover-movie) uses with_genres, with_original_language, primary_release_year, page and an allowlisted sort_by. [Search](https://developer.themoviedb.org/reference/search-movie) uses query, primary_release_year and page. Both request en-US display text and exclude adult results. The original title and language remain distinct from display language and production country. Totals can exceed the [500-page limit](https://developer.themoviedb.org/docs/errors).
- [Movie details](https://developer.themoviedb.org/reference/movie-details) uses [append_to_response](https://developer.themoviedb.org/docs/append-to-response) for [credits](https://developer.themoviedb.org/reference/movie-credits), [videos](https://developer.themoviedb.org/reference/movie-videos) and [recommendations](https://developer.themoviedb.org/reference/movie-recommendations). The service selects up to ten cast members, directors, writing, photography and score credits, plus five related summaries. It prefers official trailers and validates YouTube and Vimeo keys. Playback is an explicit external visit.
- [Genres](https://developer.themoviedb.org/reference/genre-movie-list), [languages](https://developer.themoviedb.org/reference/configuration-languages) and [configuration](https://developer.themoviedb.org/reference/configuration-details) are requested concurrently. The [image guide](https://developer.themoviedb.org/docs/image-basics) specifies combining base, size and path. The current schema example lists poster widths 92, 154, 185, 342, 500, 780 and backdrop widths 300, 780, 1280 plus original. Only backdrops retain the original option for large displays. See [image selection and measurements](IMAGERY.md).

## Exhibition selection

The [manifest](../src/features/museum/exhibitions/films.json) is the allowlist. Search and detail checks confirmed all 27 titles, including Telugu Jersey (592898) and Tamil 96 (441717). Tarsem Singh’s The Fall (14784) has a Toronto premiere on 9 September 2006 in TMDB release dates and a 2008 primary year. The exhibition shows both.

The centrepiece and optional closing exhibit use cached detail requests. backend/exhibitions.py resolves the chapter selections through TMDB.selection with three concurrent chapter lookups per process. Fresh summaries from listings, details and related films are reused. Misses request movie data without appended resources and cache normalized summaries for 30 minutes. Partial successes omit unavailable IDs. Retry reuses successful entries. Fixture mode adds title and year records for exhibition links outside the 12 fictional browse results, without artwork or invented credits.

## Filmmakers

- `GET /api/people?query=…&page=1` searches TMDB people by name with adult results excluded. Results show the known department. A person may direct outside their main department, so opening the profile checks actual movie credits. Searches cache for five minutes.
- `GET /api/people/{id}` appends movie_credits to person details. Only crew rows with job Director enter the filmography, once per film ID. The response contains basic biographical fields, portrait and film summaries with backdrops. The existing 30-minute cache and size limit apply. Cached summaries can supply exhibition selections. A film detail request now carries person IDs on crew credits.
- Fixture profiles contain only verified selections plus a limited Motwane example. They do not represent complete filmographies or include live portraits.

## Operational limits

The async HTTPX client targets api.themoviedb.org over HTTPS, with fixed paths, no redirects or environment proxies, a three-second connection timeout and eight-second I/O timeouts. Transport failures and 502/503/504 get at most one retry after 200 ms. The [rate limit](https://developer.themoviedb.org/docs/rate-limiting) is variable. A 429 starts a process-wide upstream cooldown using integer Retry-After seconds or 30 seconds by default. A 429 response forwards the remaining cooldown as Retry-After seconds. API responses use no-store. Film details include releaseDate and alternateTitles from the same cached movie request.

Each process caches up to 128 successful normalized objects with LRU eviction, skipping entries over 128 KiB serialized. Metadata lasts 24 hours, listings five minutes and film details 30 minutes. No images or authorization headers are cached by the service. Cache keys for listings include search text. Expired entries are never served and are replaced on access or eviction. Personal records and enrichment results use mode-specific IndexedDB. See [Personal Archive](PERSONAL_ARCHIVE.md) for retention and recovery. A dormant browser cannot be purged remotely.

## Before release

Read [TMDB FAQ](https://developer.themoviedb.org/docs/faq), [API terms](https://www.themoviedb.org/api-terms-of-use) and [site terms](https://www.themoviedb.org/terms-of-use) again. The developer path requires attribution and is for non-commercial use. Obtain written commercial permission where applicable. Review third-party rights, restrictions on derivatives, retention (the API terms specify a six-month ceiling), saved metadata on dormant devices and the distinction between catalogue display and redistribution. Do not assume export, training or reuse rights. The Credits notice follows the terms and live catalogue attribution follows the FAQ. See [imagery](IMAGERY.md).

Before any deployment, configure HTTPS, same-origin /api routing before SPA rewrites, secret injection and rotation, origin restrictions, request throttling, redacted operational monitoring and a privacy policy for searches, browser storage, CDN traffic and external trailer links. In-memory limits apply independently per worker. No deployment was performed.

## The Colour of Cinema

The gallery at `/colour?film=120467` combines the film's primary artwork with up to 16 validated paths per kind from [TMDB movie images](https://developer.themoviedb.org/reference/movie-images). `GET /api/films/{id}/images` caches those paths for 30 minutes. Fixture mode supplies no alternatives. The browser fetches only the selected analysis image at presentation size, with a smaller retry of the same path. Thumbnails use w300 backdrops and w92 posters. No film images are bundled. PNG imagery is opt-in and requires permission to use the image.

Measurements use a sample up to 180 pixels along the long edge. A worker clusters alpha-weighted RGB bins and reports approximate coverage. The palette shelf uses a separate version 1 IndexedDB database, `cinematheque.colour`. Only an explicit save stores a local upload. Personal Archive backups exclude this shelf. JSON includes the source reference and palette data without image bytes.

## Cinematic Moodboards

The six starters at `/colour/moodboards` use existing TMDB backdrop references from the Atlas and timeline records. The starter selections live in `src/features/moodboards/board.ts`. The library uses Film Archive search and the same primary and alternative artwork paths as The Colour of Cinema. Thumbnails use w300 backdrops and w185 posters. The studio loads selected images through the existing CORS-safe loader and includes a TMDB credit in the composition when applicable. No additional artwork is bundled.

The local `cinematheque.moodboards` database stores film IDs and paths, palette snapshots and board content separately from Personal Archive backups. Uploaded files stay on the device. The stored copy measures up to 2048 pixels on the longest edge and is shared across duplicated elements and boards. Reopening a board with TMDB artwork requires access to the referenced images. Replace or remove any unavailable image before export.

## Creative Studio

The eight editable starters at `/studio` reference existing Atlas and timeline TMDB records in `src/features/moodboards/creative.ts`. The gallery uses w342 posters and w780 backdrops. Selected images follow the Colour of Cinema loader with w780 or w500 posters and w1280 or w780 backdrops. Enlarging an export cannot recover source detail. No new artwork is bundled.

Save once to enable autosave. Format conversion creates a new project. The editor shares the moodboard database, asset keys and preview canvas. PNG and JPEG use the same rendered pixels. Mobile guides remain outside the canvas. Live images require permission before export. The editor shows attribution, with a credit strip on ordinary compositions except wallpapers and text-free work. Check rights separately before sharing or commercial use.

Personal Archive offers a separate creative JSON backup including uploads, thumbnails, saved credits and any personal text. Treat it as private. Merging adds missing keys and preserves existing records. Remote originals remain references and require network access when reopened.
