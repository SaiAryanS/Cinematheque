# Frontend architecture

## Runtime

Vite builds a client-rendered React application in strict TypeScript. `src/main.tsx` attaches StrictMode and BrowserRouter. `src/app/App.tsx` owns the masthead, main landmark, footer, native dialog host and route switch. The shell persists across routes. A pathname change replaces the page, focuses main and scrolls new visits to the top. History traversal uses browser scrolling. Route fragments focus and scroll to their targets. A future static host needs a rewrite of client routes to index.html while serving existing assets directly.

| Path                                 | Purpose                                  | Phase 4A status        |
| ------------------------------------ | ---------------------------------------- | ---------------------- |
| `/`                                  | Museum entrance                          | Working prototype      |
| `/lobby`                             | Grand Lobby, `#gallery` and `#directory` | Available              |
| `/exhibitions`, `/exhibitions/:slug` | Gallery and permanent exhibitions        | Three open             |
| `/films`, `/films/:id`               | Discovery and individual films           | Available              |
| `/directors`, `/directors/:id`       | Filmmaker gallery and retrospectives     | Available              |
| `/timeline`                          | Cinema Through Time                      | Available              |
| `/atlas`, `/atlas/:region`           | The Cinematic Atlas                      | Available              |
| `/colour`                            | Colour of Cinema                         | Placeholder            |
| `/archive`                           | Personal archive                         | Placeholder            |
| `/discover`                          | Intelligent discovery                    | Placeholder            |
| `/studio`                            | Poster and export studio                 | Placeholder            |
| `/design-system`                     | Internal specimens                       | Lazy, development only |
| Unmatched paths                      | Page missing, with return link           | Client-side fallback   |

The shell routes to Lobby and Gallery in `src/features/museum/Museum.tsx` and lazy-loads ExhibitionPage for individual exhibitions. Gallery also renders inside Lobby with nested headings. Typed local records in content.ts provide three slugs (the-human-condition, love-loss, beyond-the-frame), essays, exercises and original images. Unknown slugs offer a return link. The first four directory entries link to the archive, the Director’s Room, Cinema Through Time and the Cinematic Atlas. Other collections remain planned. Only planned routes in src/app/routes.ts use development notices.

Admission pushes a single history entry immediately. The projector effect runs on that push only. Refresh and history traversal skip it. Section links focus their fragment targets. The guide identifies current and planned destinations separately.

## Data and state

1. `src/types/frame.ts` defines a still with a title, asset URL and accessible description.
2. `src/mocks/frames.ts` imports local AVIFs. The nonempty tuple guarantees at least one frame.
3. `src/data/reel.ts` exposes indexed access and wraps in either direction. The viewer keeps its own position. Only the selected image is mounted.
4. `src/state/museum.ts` stores one active panel in Zustand. Several controls share the guide, about and credits dialog host. Native modal behavior provides focus containment. The host explicitly restores the opener on dismissal.
5. The showcase uses the same UI and timeline utilities as the entrance. Vite eliminates its development-only import during the production build.

## Permanent exhibitions

Museum content.ts owns stable IDs, slugs, numbering, original photographs, exercises and next links. In the exhibitions folder, [programme.ts](../src/features/museum/exhibitions/programme.ts) contains the typed essays, named chapters, notes and reflections. [films.json](../src/features/museum/exhibitions/films.json) lists every verified TMDB ID, display title and primary year by slug and local key. Keep this shared file with the backend at runtime and restart it after changes.

ExhibitionPage renders the writing independently of network state. Centrepiece uses the film detail route, Artwork and Save. Chapter records arrive separately and secondary posters load lazily. Fragment links focus sections. Screening derives its exhibition backlink from the manifest. API failures leave local labels and writing visible with a retry action. Missing records cannot be saved until resolved.

## Film Archive

The lazy /films route uses query state for browse, title search, paging and saved views. /films/:id renders Screening. Each poster link carries the current archive URL in navigation state, including on related-film hops. The browser history remains usable without storing provider payloads in Zustand.

src/data/films.ts uses fetch with AbortController, response keys and explicit retry. The 350 ms search delay respects IME composition. Native fetch fits these short request chains without another state library. src/features/films/watchlist.ts stores minimal versioned summaries locally. Separate keys isolate fixture and live saves.

backend/main.py defines the FastAPI routes, origin restrictions and error boundary. backend/models.py and src/types/films.ts define normalized contracts. backend/service.py implements the asynchronous TMDB adapter and bounded TTL cache. backend/fixtures.py provides deterministic responses through the same methods. See [TMDB integration](TMDB_INTEGRATION.md) for setup, endpoint parameters and retention.

## The Director’s Room

The lazy /directors route accepts a curated slug or numeric TMDB person ID. [registry.json](../src/features/directors/registry.json) holds verified portrait references and six dated films for each of thirteen people. Fixtures also read this file. [content.ts](../src/features/directors/content.ts) joins original writing by slug and film ID. Each timeline sorts six releases and any additional career events by year, independently of viewing order. Optional series labels keep the Apu Trilogy together. The first film links to /timeline#horizons. The live directing credits independently supply posters, a still for the essay, the sortable filmography and exhibition links. Non-curated profiles omit the editorial material. All saves share the archive’s mode-specific watchlist.

## Cinema Through Time

The lazy /timeline route uses ten named fragments, native links and a sticky rail. Scroll position updates the current era once per animation frame. [Era and movement texts](../src/features/timeline/content.ts) reference [historical sources](../src/features/timeline/sources.json) and a [verified film manifest](../src/features/timeline/films.json). The route fetches status and catalogue configuration. Poster and backdrop requests load progressively, with full film data fetched on the existing detail route. Dates and essays remain readable during API errors. The same manifest supplies forty landmarks and eleven additional study examples to the fixture backend. Director, essential viewing and exhibition links use existing film and person IDs. Each era requires exactly four works. Offline Star Wars uses a separate fixture ID because fictional record 11 predates the timeline.

## The Cinematic Atlas

The [Atlas overview](../src/features/atlas/Atlas.tsx) loads a static land silhouette, three film images and a local region index. Only status is requested from the API. The separately loaded regional gallery resolves the editorial manifest and joins existing timeline, exhibition and director data. It requests catalogue configuration for responsive artwork. Failure leaves the editorial content and navigation intact. See [records, limitations and sources](ATLAS.md).

## Future integration boundaries

- Evaluate PostgreSQL directly or managed through Supabase. Separate shared catalog records from private viewing history, notes and lists. Enforce per-user access on the server. Pick authentication and storage before accepting personal data.
- Plan Letterboxd CSV ingestion around preview, field validation, duplicate detection, ambiguous title matching and explicit confirmation before persistence. Keep raw uploads and personal data out of logs.
- Add semantic recommendations behind the same API boundary. Return ranked film IDs with a readable explanation and preserve a non-personalized path when history is unavailable.
