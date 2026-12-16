# Cinematheque

_The Art of Storytelling._

An independent digital museum of cinema. **Enter the museum** opens the [Grand Lobby](http://127.0.0.1:5173/lobby). Explore three [featured exhibitions](http://127.0.0.1:5173/exhibitions) or browse the [directory](http://127.0.0.1:5173/lobby#directory) and [Film Archive](http://127.0.0.1:5173/films). See [screenshots](docs/screenshots/).

## Local development

Use npm and a compatible Node.js version (22.22+, 24.x or 26+ within the ranges in `package.json`). This phase was tested with Node 26.15.0 and npm 11.21.3. The film routes need a Python backend. Fixture mode requires no credentials or paid services. Use Python 3.13 and uv, or follow the [standard venv and live-mode instructions](docs/TMDB_INTEGRATION.md).

From the repository root, set up the API once.

```sh
uv venv backend/.venv --python 3.13
uv pip sync --python backend/.venv/bin/python backend/requirements.txt
```

For real film posters, configure [backend/.env for TMDB](docs/TMDB_INTEGRATION.md#switch-to-tmdb) once, then start the live API in one terminal.

```sh
npm run api
```

For offline development without credentials, use `npm run api:fixture`. Exhibition posters are unavailable in fixture mode. Stop the previous API before switching modes and refresh the page.

Start the frontend in another terminal. Skip npm ci if dependencies are already installed.

```sh
npm ci
npm run dev
```

Open [the entrance](http://127.0.0.1:5173/) or the [development showcase](http://127.0.0.1:5173/design-system). If the port is occupied, use the URL Vite prints. The showcase is intentionally absent from public navigation and production routing.

## Commands

| Command                                   | Purpose                                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run dev`                             | Start Vite on loopback                                                                           |
| `npm run typecheck`                       | Check application, tests and configuration in strict TypeScript                                  |
| `npm run lint`                            | Run ESLint with zero warnings allowed                                                            |
| `npm run format` / `npm run format:check` | Write or check Prettier formatting                                                               |
| `npm test` / `npm run test:watch`         | Run Vitest once or interactively                                                                 |
| `npx playwright install chromium webkit`  | Install the two test browsers after setup or a Playwright update                                 |
| `npm run test:e2e`                        | Start isolated Vite and fixture servers on ports 5180 and 8011 and run Chromium and WebKit tests |
| `npm run build`                           | Type-check and build optimized assets into `dist/`                                               |
| `npm run preview`                         | Serve the last production build locally                                                          |

Run `backend/.venv/bin/python -m pytest -q backend` for the API tests. Live mode uses TMDB_READ_ACCESS_TOKEN on the backend only.

## Where to start

- `src/app` owns the React Router shell, routes, dialogs and focus management.
- `src/features` contains the entrance, museum, lazy Film Archive and a lazy development showcase. `src/shared` contains UI and motion utilities.
- `src/styles`, `src/assets` and `public` contain visual tokens, local media, a favicon and font licenses.
- `src/data`, `src/mocks` and `src/types` separate the reel contract from local content. `src/state` holds cross-feature UI state.
- `tests/unit` and `tests/e2e` cover data, palette, routing and browser behavior.

See [progress](PROGRESS.md), [architecture](docs/ARCHITECTURE.md), [design system](docs/DESIGN_SYSTEM.md), [image provenance](docs/IMAGERY.md) and the [roadmap](docs/ROADMAP.md). Future coding agents should read [AGENTS.md](AGENTS.md) first.
