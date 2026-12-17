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
