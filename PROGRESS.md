# Cinematic Atlas · Manam

Added Manam between Udaan and Sita Ramam in India. The live catalogue confirmed TMDB 253533, Telugu, 2014 and Vikram Kumar (85598). The poster and backdrop both returned JPEGs. India and Passport now draw from eight selections and the Atlas overview totals 74 across twelve galleries. Exhibitions unchanged. No tests, builds or browser automation.

# Phase 5.R7.2 · Artwork Studio preview and PNG export

One rejected image previously stopped the whole print. Permission-gated image requests now load independently with bounded fallback, per-film warnings and a numbered frame when unavailable. The mount follows the native canvas ratio. Preview and PNG share that canvas, with separate rendering and encoding feedback.

Static review and one TMDB poster header check only. The response allowed cross-origin access. The original Safari image failure remains unconfirmed. Manually compare all three formats in Safari and Chromium, including missing artwork, retry and permission off. No browser run or PNG generation.

# Phase 5.R7.1 · Duplicate reconciliation and Passport

Separated verified identity from bulk eligibility. Different source links and complementary personal flags no longer veto shared IDs. Conflicting ratings, reviews and exhibition placements require review. Passport separates possible unresolved watched matches from unwatched selections without awarding completion. Static review only. Live IDs, counts and reconciliation remain unverified.

# Phase 5.R7 · Matching and duplicate reconciliation

Removed blanket same-year and pagination vetoes. Retry with improved matching revisits unresolved rows using museum and confirmed source IDs, ranked titles and aliases, release years and available credits. Compare candidates supports individual review and explicit bulk confirmation of verified museum proposals.

Different Letterboxd URL forms, name-based fallback keys and separate TMDB watchlist keys could split one film across records. Preview duplicates separates shared identifiers from weaker evidence. Confirmed merges preserve diary events and personal values, redirect exhibition and annual references and retain aliases for repeat imports. Settings can download the latest pre-merge snapshot for Restore JSON backup → Replace archive. Download it before another merge, replacement or clear.

Static review only. No live data access, TMDB run, browser, tests, typecheck or build. The reported 530 ambiguous and 5 unmatched films still require user-initiated retry. Group causes and counts remain unverified against the live archive. Check TMDB 62, homonyms, same-day rewatches, conflicting ratings, export and repeat import on a copy.

# Phase 5.R6 · Recovery checkpoint

Fixed the Personal Atlas runtime import, narrowed the checked canvas context for print helpers, isolated Library and Watchlist state by navigation entry and checked persisted metadata before scheduling exhibition enrichment. Public routes, museum folio styling, collections, diary-based annual figures, queue controls and PNG preparation received static review.

`npm test -- tests/unit/personal.test.ts tests/unit/enrichment.test.ts` passed 13 tests. `npm run typecheck` initially reported 11 diagnostics and passed after correction. `./node_modules/.bin/vite build` passed once, avoiding the build wrapper’s duplicate type-check. Backend changes predate recovery. No backend tests, live requests, browser runs, real collection operations or PNG generation. Ready for manual acceptance of navigation, responsive layouts, persistence, matching, year selection and all print formats. Same-day imports with indistinguishable evidence remain order-sensitive.

# Phase 5.R5 · Cinematic Wrapped and Artwork Studio

Refined all nine chapters and six print templates. Explicit diary years stay selected even when empty. Annual views distinguish viewings, unique films, diary ratings and known runtime. Template prerequisites and controls now stay within their own design. The studio retains the selected format, prepares a full-size PNG from the preview canvas and blocks incomplete image exports until retry or an explicit typography-only choice. Image permission remains opt-in.

Static review only. No browsers, validation commands or PNG generation. Manually check year changes, missing data, all three print dimensions, long titles, blocked images, keyboard navigation and repeated export actions.

# Phase 5.R4 · Personal Archive visual refinement

Aligned archive navigation, section gutters, editorial type and controls. Settings now groups preferences, Letterboxd import, matching, local privacy, backups and data management in six numbered sections. Refined catalogue status, diary navigation, DNA charts, Personal Atlas, Passport stamps and exhibition previews. Preserved the R3 poster grids, data operations, calculations and confirmation prompts. Wrapped and Artwork Studio remain out of scope.

Static review only. Manual checks remain for narrow layouts, keyboard focus, empty and unavailable states, long titles, Settings confirmations and the live preview.

# Phase 5.R3 · Personal film cards and artwork

Personal galleries now share responsive TMDB sources with the public archive, including the Phase 2.1 original-backdrop rule and a sized fallback. Shared 2:3 posters distinguish pending matches, unavailable posters and failed images. Adjusted shelf and gallery widths, diary thumbnails, filmstrips and exhibition framing. Existing density controls, progressive loading and enrichment remain in place.

Static review only. Manually check phone, tablet and high-DPI desktop layouts, keyboard scrolling, enrichment without refresh and blocked artwork requests. No live requests or automated validation.

# Phase 5.R2 · Catalogue enrichment and import integrity

Imports previously saved pending records without starting the queue. Overview and Library put matching behind collapsed controls. Overview, Library, Watchlist and Settings now show progress and recovery actions. Confirmed CSV imports start the existing three-worker queue by default with a local opt-out. The Studio shares the queue. Detail records now retain synopses. Conflicting identities and adjacent-year suggestions require review. Import reconciliation distinguishes viewing and film URLs, keeps same-day repeats and reports possible duplicates without merging them.

Static source review only. No live requests, local archive operations or automated validation. Manual checks remain for backend access, pause/refresh/resume, metadata, mapping review and repeat imports.

# Phase 5.R1 · Personal Archive layout repair

All archive sections now use a full-width block under `.personal-archive`. This isolates them from the public museum’s `.folio` flex and link sizing. Tightened grid sizing, title wrapping and 2:3 poster fallbacks. The personal map and DNA activity rows fit narrow containers. Static review only. Manual Safari checks remain for all ten sections, navigation, long titles, missing artwork and horizontal overflow.

# Phase 5.8 · Cinematic Wrapped and shareable artwork

Wrapped shares nine chapters between a manual presentation and a scrolling overview. Dated diary entries drive activity, runtime and rating totals. Annual DNA uses distinct films, annual diary scores and the existing evidence thresholds. Optional film-of-the-year choices use local annual records and schema 1 backups.

The Artwork Studio renders six templates in three PNG sizes using local Canvas, existing themes, fingerprint paths and museum progress. Images are opt-in with typographic fallbacks. Sharing depends on device support. No generated files are persisted. Static review only per brief. Manual verification remains with the owner. This closes the Personal Archive implementation scope. Phase 6 remains untouched.

# Phase 5.7 · Personal Exhibitions

The Curatorial Studio at `/archive/exhibitions` adds a private gallery, six themes, four cover options, ordered chapters, film notes and opening, closing and featured selections. Library, Watchlist, museum and catalogue films share existing archive identities. Gallery, Film Programme and Collection use the same renderer for preview and presentation.

Optional collection fields travel in schema 1 backups. IndexedDB autosaves drafts and ready exhibitions locally. Artwork and catalogue statistics depend on available metadata. Static review only per brief. Manual verification remains with the owner.

# Phase 5.6 · Personal Atlas and Museum Passport

The archive navigation, overview and DNA open `/archive/atlas` and `/archive/passport`. A lazy local map and searchable directory connect country records, rankings and original languages to Library filters. Existing DNA analytics count each unique watched film once per credited production country. Coverage excludes missing credits and averages require three ratings.

The Passport reads existing selections across 3 exhibitions, 13 essential collections, 10 eras and 12 galleries. Confirmed live IDs and enriched automatic matches count in every relevant collection and once overall. Remaining titles are unconfirmed. Historical labels and small territories may be directory-only. No persistence, enrichment or public gallery changes. Static review only per brief. Manual verification remains with the owner.

# Phase 5.5 · Cinematic DNA

The DNA page combines a deterministic, interactive SVG engraving with eleven evidence-based readings, up to three secondary affinities, representative films and local charts for lifetime totals, genres, decades, credits, ratings, languages and dated activity. Genre evidence requires at least 12 watched films, 10 with genres and 60% coverage. Rating comparisons require three ratings. Detail updates are batched during enrichment. Existing Atlas, museum progress, Wrapped and storage remain in place. Static review only. Browser and automated checks are reserved for the owner.

# Phase 5.4 · Viewing Diary

The diary now groups dated viewings by month and day, with a calendar, annual activity sheet, monthly summaries, filters and progressive loading. A shared dialog supports personal and catalogue film selection, viewing-specific ratings, reviews, rewatches and confirmed deletion. Undated films link to a filtered Library view. Existing IndexedDB schema, enrichment and analytics are unchanged. Static review only. Manual checks remain with the owner.

# Phase 5.3 · Personal Film Library and Watchlist

The shared ivory catalogue adds responsive poster densities, compact rows, searchable filters, progressive loading and a personal record dialog with half-star ratings and manual matching. Watchlist picks use the filtered collection. Watched status and saving remain independent. Recent Watchlist order uses record updates because no separate save timestamp exists. The preview uses available local metadata without fetching synopses. Existing storage, mappings and queue are unchanged. Static review only, with testing reserved for the owner.

# Phase 5.2 · Personal Archive overview

The overview pairs local film artwork with collection totals, recent diary entries, liked films and ratings of 4½ or higher, the existing DNA fingerprint, exhibition and Wrapped previews, and public museum links. Shared navigation and a compact enrichment panel reuse existing routes and queue controls. No personal storage, backend or analytics changes. Static review only. Browser and automated checks are reserved for the owner.

# Phase 5.1 · Personal data and metadata enrichment

Library now processes pending identities and incomplete mappings with three workers, shared catalogue requests, year and alternate-title checks, backoff and persistent per-record results. Navigation no longer cancels matching. Resume after reopening the tab and retry failed requests separately. Metadata coverage reflects available values. Re-imports recognize film URLs attached to older title/year keys. No record deletion, automatic source merges or database version change. [Usage and recovery](docs/PERSONAL_ARCHIVE.md).

13 focused frontend tests and 8 mocked backend checks passed, as did TypeScript. Browser persistence, live coverage and personal counts await owner verification. No live bulk run or browser testing. Phase 5.2 remains pending.

# Phase 5 · Personal Archive and Cinematic DNA

The Personal Archive opens at /archive. [Import, backup and usage notes](docs/PERSONAL_ARCHIVE.md) describe the controls and local data model.

- **5A** · IndexedDB migration, typed records, transactional imports, CSV preview, local backup, validated merge, replacement and erasure. Synthetic validation covers duplicate imports, malformed and multilingual CSV, repeat diary entries and 5,000 films.
- **5B** · Film-page personal controls, library filters and sorting, diary editing, watchlist integration, local mapping review and cancellable serial enrichment. Browser tests cover legacy saves, persistence across reloads, pause, ambiguous results and manual confirmation.
- **5C** · Runtime coverage, monthly and yearly activity, rating summaries, director and genre comparisons, multiple rule-based affinities, a deterministic fingerprint, personal Atlas and museum progress based on confirmed mappings.
- **5D** · Private exhibitions, editable ordering and notes, three annual chapters and local PNG export with selectable dimensions. Chromium and WebKit checks exercise synthetic import, backup, local exhibitions, manual logging, annual retrospective and download.

Validation passed on 18 December 2026. The six targeted unit files passed 16 tests, including museum counts and a 5,000-film synthetic import. Six selected Chromium and WebKit checks passed with the fixture backend. Formatting, lint, TypeScript and the production build passed. Production preview checks covered Settings, Library and DNA at 320, 768 and 1440 pixels with reduced motion. No real Letterboxd export, bulk live matching or full regression run was used.

Storage remains specific to each browser and catalogue mode. Similar titles, alternate spellings and uncertain identities can require manual selection. Same-day diary duplicates rely on source order. The selected-region map represents the museum’s twelve groupings. Phase 6 is pending.

# Phase 4C · Complete

17 December 2026

Manchester by the Sea (2016, Kenneth Lonergan, TMDB 334541) joins Finding Meaning in The Human Condition. The Lunchbox (2013, Ritesh Batra, TMDB 191714) joins The People We Meet in Love, Loss & Everything in Between. Both chapters use the existing responsive three-film composition. Good Will Hunting and Meri Pyaari Bindu remain the centrepieces. Beyond the Frame is unchanged. Three exhibitions now hold nine films each, 27 in total. The 13 filmmaker profiles, 78 essentials, ten eras, 40 landmarks, twelve regions and 73 Atlas selections are intact.

Live TMDB search, film details and poster requests confirmed both records and artwork. Editorial references include the [BFI on grief](https://www.bfi.org.uk/features/foxtrot-grief-mourning-films) and [Sony Pictures Classics on The Lunchbox](https://www.sonyclassics.com/downloads/TheLunchbox-Release.pdf). Existing chapter metadata caching, retry, fixture records and film backlinks use the updated manifest.

All twelve Atlas markers open their galleries directly. Hover and focus update the preview. The alternate link and directory remain. On phones the same map pans horizontally. Back restores the latest region and scroll position within the running app. A reload clears that memory.

Nine content tests, two backend checks and 20 targeted Chromium and WebKit cases passed, including phone taps, map history, film navigation and shared saves. TypeScript and production build passed. No physical-device checks or full regression suite. Phase 5 remains pending. No push or deployment.

# Cinematic Atlas · Indian gallery expansion

17 December 2026

Mayabazar (1957) follows Pather Panchali in A Cinema of Many Voices. A new introduction and viewing note explore the studio craft of Telugu mythological cinema. The gallery reuses the Era III record, artwork and director credit (TMDB film 158023). Its existing ID lookup links back to The World Beyond Hollywood. All six original Indian selections remain in order.

The Atlas now has 73 entries across 12 regions, seven in India and six in each other gallery. Counts follow the editorial data. On wide screens Sita Ramam closes the Indian gallery at full width. Map navigation is unchanged. Four targeted Atlas and timeline content tests passed, along with the TypeScript production build. Browser tests were updated but not run in this focused pass.

# Phase 4A.1 · Complete

17 December 2026

Cinema Through Time now pairs Savitri’s work across two eras. Mayabazar (1957, Telugu, TMDB 158023, K. V. Reddy) replaces Vertigo in Era III. The text recognises both Telugu and Tamil production. Mahanati (2018, Telugu, TMDB 459713, Nag Ashwin) replaces Mad Max: Fury Road in Era IX. Reciprocal film links connect Savitri as Sasirekha with Keerthy Suresh’s portrayal. Updated both introductions, cinematic language, historical developments and sources. The general archive and other collections are unchanged.

The timeline retains ten eras with four unique works each, forty in total. Other collections retain 25 exhibition films, 13 filmmakers with 78 essentials and 12 Atlas regions with 72 entries. Live TMDB verification confirmed titles, years, languages, directing credits and cast. Nine targeted frontend tests and two timeline fixture tests passed, along with TypeScript and the production build. Live Chromium preview decoded both posters and both new backdrop references, confirmed film routes and watchlist state on detail pages and checked widths of 320, 768 and 1440 pixels. No screenshots, push, deployment or Phase 5 work.

# Phase 4B · Complete

17 December 2026

The Cinematic Atlas opens at /atlas from the Grand Lobby and guide. A local Natural Earth coastline map, keyboard selection and a responsive directory lead to twelve /atlas/:region galleries. Each includes a regional essay, movement study, six film notes, watchlist controls, director and film links, timeline connections and a related gallery. Existing exhibition links are derived from film IDs. All 25 exhibition films, 13 curated profiles with 78 essentials and ten eras with 40 landmarks are preserved.

[Regional records and historical sources](docs/ATLAS.md) document the typed index, 72 verified TMDB selections, 18 reused landmark records and 54 additional records. The overview requests only API status. The gallery module and responsive artwork load on demand. Production preview decoded the three opening images, 72 posters and twelve panoramas. Reviewed five screenshots in test-results-visual/4b.

24 frontend tests and 31 backend tests passed. All 76 Chromium/WebKit cases passed across targeted and regression runs, including a rerun of the updated museum guide test that still expected a planned Directors room. Checked widths from 320 to 1440 pixels, reduced motion, focus, retry and navigation. Physical devices and screen readers remain untested. Production country filtering is deferred because the archive supports original language only for this distinction. The archive link is explicitly unfiltered. TMDB artwork paths can change.

Phase 5 remains pending. No dependencies added, push or deployment.

# Phase 3B.1 · Complete

17 December 2026

[The Poetry of Ordinary Life](/directors/satyajit-ray) adds Satyajit Ray (TMDB 12160) as the thirteenth portrait. The original twelve selections of six are intact, bringing the total to 78. The directory closes with a full-width study above phone sizes. The new essay, six notes and twelve dated milestones share the existing profile, search, watchlist and directing credits. The Apu Trilogy keeps viewing order while the career follows release order. Pather Panchali links back to Cinema Through Time, Era III. All 40 landmarks and 25 exhibition films remain.

Live TMDB checks matched each release year, Bengali original title and directing credit for Pather Panchali (5801), Aparajito (897), The World of Apu (896), The Music Room (822), Charulata (35790) and The Big City (60567). The directing feed returned 38 entries at verification. Production preview loaded Ray’s portrait, the Charulata still and six posters. Inspected desktop, tablet and phone layouts. Seven targeted unit tests, four backend checks and eight Chromium/WebKit cases passed including a rerun with the watchlist assertion scoped to the film page. Production build passed. Physical devices and screen readers were not tested. No Phase 4B work, push or deployment.

Editorial sources include [Ray’s early design work](https://satyajitray.org/advertising-graphic-design/), [London influences](https://satyajitray.org/bicycle-thieves-effect/), [Cannes’ 1956 record](https://www.festival-cannes.com/en/f/pather-panchali-2/), [Criterion on the Apu Trilogy](https://www.criterion.com/boxsets/1145-the-apu-trilogy), [Charulata](https://www.criterion.com/current/posts/2872-charulata-calm-without-fire-within), [BFI on musical fantasy](https://www.bfi.org.uk/lists/deep-cuts-10-lesser-known-satyajit-ray-films), [Academy Film Archive on the honorary award and preservation](https://www.oscars.org/film-archive/collections/satyajit-ray-collection) and [Criterion on restoration](https://www.criterion.com/current/posts/3550-restoring-the-apu-trilogy).

# Phase 4A · Complete

17 December 2026

Cinema Through Time opens at /timeline from the lobby and guide. Ten anchored eras span 1895 to the present. Forty landmark films have original notes, saves, filmmaker links and exhibition connections where available. Ten expandable studies distinguish movements from regional traditions. The [source index](src/features/timeline/sources.json) includes BFI, Criterion, Library of Congress, National Science and Media Museum, Cannes and Academy records. Casablanca displays the 1942 premiere alongside TMDB’s 1943 release.

Preserved the original thirty selections and added The General, Bicycle Thieves, Singin’ in the Rain, The Good, the Bad and the Ugly, Jaws, Grave of the Fireflies, Good Will Hunting, Fantastic Mr. Fox, The Grand Budapest Hotel and Dune: Part Two. Each era pairs four works in two rows, with a single sequence on phones. The miniature dining room in Fantastic Mr. Fox opens Worlds Without Limits. Existing film IDs connect visitors to essential viewing and to Good Will Hunting at the centre of The Human Condition. The 25 exhibition films and 72 essential selections are unchanged.

Verified 40 landmarks and 11 further study examples through TMDB. Live production preview decoded all 40 posters and ten era backdrops. Only status and catalogue configuration were requested from the API on entry. Artwork paths are a dated snapshot and may change upstream. Five screenshots in test-results-visual/4a were inspected before expansion. Post-expansion checks used browser geometry at 320–1680 pixels without further captures.

Initial checks passed with 22 frontend and 28 backend tests. After expansion, six targeted unit tests, two backend timeline tests, eight Chromium and WebKit checks and the production build passed. The fixture check covers all 51 detail records. Both browsers passed the additional narrow bookmark alignment check. Physical devices and screen readers remain untested. Phase 4B is pending. No push or deployment.

# Phase 3B · Complete

17 December 2026

The Director’s Room opens from the lobby and guide. Twelve original retrospectives pair 72 verified selections with six release milestones each. Film credits link to curated or factual profiles. Search, chronological sorting, progressive filmographies, shared saves and automatic exhibition connections are live. See [architecture](docs/ARCHITECTURE.md#the-directors-room).

Live checks matched all twelve people, portraits and 72 directing credits, years and poster paths. Bong’s essentials include Mickey 17. The Host appears in his wider filmography. Motwane search returned Udaan and Lootera with both exhibition links. Reviewed six captures in test-results-visual/3b.

27 backend, 20 unit and 12 targeted Chromium/WebKit checks passed, including navigation, saves, retry and responsive checks from 320 to 1728 pixels. Production build passed. Physical devices and assistive technologies were not tested. Timelines cover selected releases. Full credits depend on TMDB, including undated entries. No push or deployment.

# Phase 3A.2 · Complete

17 December 2026

Beyond the Frame now opens with Blade Runner 2049, proceeds through two paired chapters and The Colours of Longing triptych, and closes with a panoramic presentation of The Fall. Fitoor (2016, Abhishek Kapoor, TMDB 376047) joins In the Mood for Love and Lootera. Gallery counts derive from the shared manifest. The three exhibitions contain 8, 8 and 9 films, 25 in total.

Two content tests, focused Chromium and WebKit checks at 320, 768 and 1440 pixels, and the production build passed. Live preview confirmed all nine posters, Fitoor’s 3840 × 2160 original backdrop, mobile w780 selection, save state and backlink. Three local review images are in test-results-visual/3a2.

# Phase 3A.1 · Complete

17 December 2026

Beyond the Frame now pairs Lootera (2013, TMDB 205017) with In the Mood for Love in Colour as Emotion. Life of Pi (2012, TMDB 87827) joins Worlds Within a Frame. Interstellar moved to The Language of Light to preserve the chapter layout. Blade Runner 2049 remains the centrepiece. The shared manifest updates offline fixtures and film-page links.

Both content tests and the production build passed. Live TMDB checks confirmed directors, years, poster and backdrop downloads, fixture agreement and continued archive discovery of RRR and Dune: Part Two. The three exhibitions retain 24 films.

# Phase 3A · Complete

17 December 2026

Three permanent exhibitions now connect nine chapters and 24 verified films to the archive and saved films. Preserved the introductory studies and exercises. Added original essays, notes, centrepieces, chapter links, reflections and film backlinks. See [architecture](docs/ARCHITECTURE.md#permanent-exhibitions) and [selection and caching](docs/TMDB_INTEGRATION.md#exhibition-selection).

- 25 backend and 17 unit tests passed. The full browser run passed 50 of 52. Two navigation checks exposed an overlapping note. After correcting the layout, all four exhibition cases passed in targeted Chromium and WebKit reruns, including mobile bookmark geometry.
- Ruff, ESLint, Prettier, TypeScript and production build passed. Live checks confirmed all 24 IDs, titles, years and poster paths, three directors and backdrops, plus saving Udaan and returning from its detail page.
- Production preview used Chromium at 1440 and WebKit at 768 and 390 CSS pixels. Backdrops selected original on desktop and high-density tablet, w780 on phone. Local review images are in test-results-visual/3a. Mobile chapter corrections verified by geometry after reaching the six-capture limit. Physical devices and screen readers remain unverified.

Phase 3B is reserved for the Director’s Room. No new dependencies, push or deployment.

# Phase 2.1 · Complete

17 December 2026

- Retained the museum layout. Removed the 1280px backdrop ceiling on large and high-density screens. Increased detail poster resolution and kept responsive gallery thumbnails. See [measurements](docs/IMAGERY.md).
- Unified archive search and native selects, keyboard focus, clear action, reset and responsive layouts. No new dependencies.
- Live comparison used Good Will Hunting, Aashiqui 2, Dune: Part Two and a missing-art record. Local report in test-results-visual/index.html. Aashiqui 2 remains limited to 1280 × 720. Larger originals increase bandwidth and decode cost.

## Verification

23 Pytest, 16 Vitest and 48 Playwright checks passed. Ruff, ESLint, TypeScript, Prettier and production build passed. Tested Chromium and Playwright WebKit on macOS with emulated DPR and viewport sizes. Native Safari menus, physical mobile devices and screen readers remain unverified.

## Next

Review media permissions, retention and commercial terms before release. Phase 3 remains pending. No deployment or push.
