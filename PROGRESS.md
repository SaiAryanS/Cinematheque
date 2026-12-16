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
