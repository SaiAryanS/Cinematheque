# Cinematheque design system

Open [the showcase](http://127.0.0.1:5173/design-system) during development for live specimens. Its controls, type, frames and motion are shared with the entrance.

## Visual identity

The masthead pairs a radial projector mark with the Cinematheque wordmark. A two-line headline and a single film gate share the main space. The short introduction and a single primary action sit together. Film-edge numbers, a fine registration mark at each corner and a restrained grain texture suggest a physical print. Grain is a static SVG tile. There is no looping media.

## Colour and contrast

Edit `src/styles/tokens.css` for the palette and theme roles. Use roles for interface elements and palette tokens for the limited decorative exceptions.

| Colour             | Token        | Value   | Intended use                         |
| ------------------ | ------------ | ------- | ------------------------------------ |
| Signature Burgundy | `--burgundy` | #790B13 | Entrance background, paper actions   |
| Warm Ivory         | `--ivory`    | #FFF0DC | Primary type, light surfaces         |
| Midnight Burgundy  | `--midnight` | #260609 | Text on paper, hover fill            |
| Muted Rose         | `--rose`     | #B76A60 | Paper ornament                       |
| Vintage Gold       | `--gold`     | #B69A68 | Rules, diamonds and film edge on ink |
| Ink Black          | `--ink`      | #171311 | Film gate                            |

Use `--background` and `--surface` for planes, `--text` and `--secondary` for ink, `--border` for dividers and `--accent` for ornaments. Keep `--action` with `--on-action` and `--hover` with `--on-hover`. Dialogs and `.paper` reverse the theme. Use a 2px `--focus` outline with 5px clearance and retain keyboard focus visibility.

Calculated sRGB contrast for solid colour pairs, rounded to two decimals.

| Pair             |   Ratio | Ordinary text |
| ---------------- | ------: | ------------- |
| Ivory / burgundy | 10.03:1 | Pass          |
| Ivory / midnight | 16.85:1 | Pass          |
| Ivory / ink      | 16.48:1 | Pass          |
| Gold / ink       |  6.87:1 | Pass          |
| Gold / burgundy  |  4.18:1 | Avoid         |
| Rose / burgundy  |  2.80:1 | Avoid         |
| Ivory / gold     |  2.40:1 | Avoid         |
| Ivory / rose     |  3.58:1 | Avoid         |

The Vitest suite reads source tokens and checks the primary combinations against a 4.5:1 threshold. Recheck actual composites when adjusting opacity, photography or texture.

## Typography and layout

- Cormorant Garamond regular and italic set the entrance headline, with a 0.94 line height and fluid size. Use medium weight for section titles and semibold for the wordmark. Reserve italics for emphasis and frame names.
- Inter carries readable introductions, prose and controls. IBM Plex Mono sets archival labels, dates and film metadata with generous tracking.
- Vite bundles four Latin WOFF2 files from Fontsource. Preload the two display faces. The SIL Open Font License texts are under `public/fonts`. Review coverage before adding other scripts.
- The shell is 90% wide, capped at 108rem. The entrance uses a 45% text column and a 52% viewer. At 880px and below the text leads into a stacked viewer. At 700px and below the shell uses 6% side margins. Let the page grow vertically.
- Separate actions with whitespace and thin rules. The frame reserves its aspect ratio and the arrows maintain 44px targets. Allow manual frame changes only. Keep the caption in a polite live region.

## Motion

| Event                                         |                   Duration | Owner            |
| --------------------------------------------- | -------------------------: | ---------------- |
| Action arrow on hover or focus                |                     200 ms | Motion for React |
| Colour transitions                            |                     200 ms | CSS              |
| Secondary page, dialog and changed still fade |                     320 ms | CSS              |
| Entrance text rise by 15px                    | 650 ms, staggered by 75 ms | GSAP             |
| Film gate reveal                              |                     850 ms | GSAP             |

JavaScript timing values live in `src/shared/motion/timing.ts`. Keep corresponding CSS durations in `tokens.css` aligned. Motion and CSS fades use cubic-bezier(0.22, 1, 0.36, 1). GSAP uses power3.out in a scoped, reversible timeline. Motion only translates the inner arrow. CSS owns colour and the image element inside the gate.

Reduced motion removes CSS animation and transitions, reverts the GSAP sequence and replaces the moving arrow with a static one. Native scrolling is the default. Lenis is installed and inactive, with no scroll listeners or frame loop. Before enabling it in any later phase, verify anchors, history restoration, keyboard and touch scrolling, dialog behavior and a native reduced-motion fallback.

## Museum interiors

The burgundy lobby opens onto an auditorium panorama. The ivory gallery alternates image and text order above 850px and stacks images first on smaller screens. Midnight surrounds the full still and its reading. The directory links the open Film Archive and marks the remaining collections as planned.

Admission pairs a one-second CSS shutter and light line with the existing GSAP text and image reveal. Navigation never waits on animation. The overlay ignores pointer events. Gallery prints reveal once on intersection and scale subtly on hover or keyboard focus. Reduced motion skips the shutter, reveals and scale effects. Native vertical scrolling remains enabled.

## Film Archive

Ivory browse pages use the museum folio, underline controls and a four-column poster gallery that reduces to three and then two columns. Posters reserve a 2:3 frame. The bookmark is a separate keyboard control. Display titles use editorial type, multilingual originals use system fallback with language hints, and years and languages use archival labels. Fixture poster lettering is restricted to fictional records.

Screening pages use midnight with a panorama and overlapping poster. Keep synopsis and credits on a solid surface. Omit missing facts and give failed media a stable fallback. Use clearly attributed audience ratings only with votes. Trailers open externally on request.

### Film Archive controls

Use native selects with normalized appearance, one decorative chevron, 48px control height and square edges. Labels use IBM Plex Mono and values use Inter. The title field uses one underline across the icon, text and clear action. Focus increases the underline from 1px to 3px, with an outline in forced-colour mode. The clear action has its own keyboard indicator. Use four columns above 900px, two through 601px and one below. Operating systems retain control of native option popups.
