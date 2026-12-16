# Working on Cinematheque

## Before editing

Read PROGRESS.md and the current user brief. Check the working tree and inspect affected files. Preserve unrelated changes. Stay inside the requested phase and document any decisions that change the roadmap. Never commit secrets. Get explicit authorization before pushing or deploying.

## Product and craft

Cinematheque is an independent digital museum of cinema. Its tagline is “The Art of Storytelling.” Think in terms of an exhibition, with purposeful typography, photographic framing and enough space for the visitor to look closely. Keep copy specific and brief. Avoid streaming grids, dashboard cards, gratuitous icons, glass effects, loud gradients and autoplay.

- Use the semantic roles in src/styles/tokens.css. Burgundy #790B13 and ivory #FFF0DC dominate. Midnight #260609 and ink #171311 support surfaces and film edges. Rose #B76A60 and gold #B69A68 are accents. Check new pairs for contrast.
- Use Cormorant Garamond for display, Inter for reading and controls, IBM Plex Mono for records. Keep fonts local and preserve their licenses.
- Only use original or appropriately licensed media. Record provenance, attribution and final paths in docs. Label fictional material clearly. Never pass generated frames off as historical evidence.

## Code boundaries

- Use strict TypeScript, named functional components, narrow types, semantic HTML and existing Prettier conventions. Keep related styles with features. Use Tailwind utilities for straightforward arrangements and CSS for tokens and editorial composition.
- Keep path definitions and layout in src/app, reusable components and animation in src/shared, and domain-specific behavior under src/features. Shared modules should not import features.
- Keep transient state local. Zustand handles state shared across the shell and features. Keep data interfaces separate from mock fixtures and transport details. No API secrets in browser code or Vite variables.
- Use npm, maintain package-lock.json and check engines and peers before adding or upgrading dependencies. Prefer platform capabilities and installed libraries. Avoid duplicate animation engines driving the same property.
- Keep the internal showcase behind import.meta.env.DEV. A new route should have a title, a clear navigation path and keyboard coverage.

## Accessibility and performance

Support 320px and up. Retain a skip link, accessible names, visible focus, logical traversal, dialog dismissal and focus return. Respect prefers-reduced-motion, including during a session. Preserve native anchors, keyboard scrolling and history. Target at least 4.5:1 for ordinary text and 3:1 for large type and meaningful control boundaries.

Reserve image space, serve small local assets, load secondary routes on demand and clean up timelines on unmount. Avoid continuous rendering, heavy shaders and unmeasured preload additions. Use GSAP for coordinated sequences and Motion for component gestures.

## Validation and handoff

Run targeted checks as changes land. Before a phase handoff, run npm run format:check, npm run lint, npm run build, npm test and npm run test:e2e. Inspect real browser layouts at phone, tablet and desktop widths. Verify reduced motion, focus and the production preview. Report skipped checks and limitations. Update PROGRESS.md after every phase, along with relevant design, architecture and usage notes.

## Film catalogue

Read docs/TMDB_INTEGRATION.md before changing the adapter. Keep TMDB_READ_ACCESS_TOKEN in the backend process only. Use the explicit fixture backend for tests and report live verification separately. Keep normalized Python and TypeScript models aligned. Run backend/.venv/bin/python -m pytest -q backend. Preserve the two search modes, artwork fallbacks, attribution, watchlist isolation and explicit trailer activation.
