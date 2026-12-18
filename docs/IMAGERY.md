# Entrance studies

All three images were generated for Cinematheque using the built-in OpenAI ImageGen tool. They are fictional studies, with no reference stills or source film. Do not catalogue them as documentary photographs. The app credits them in the Credits dialog.

Original PNG outputs were encoded locally as 1536 × 1024 AVIF files using macOS sips at quality 70. The gate, perforations, registration marks, colour treatment and grain are separate presentation layers. The following are the final prompts.

## `src/assets/spectator.avif`

Use case: photorealistic-natural. Create an original, arresting 1960s European art cinema still. Landscape 3:2 vintage black-and-white 35mm film photograph, edge to edge. A tight intimate side profile of a beautiful adult woman in her early 30s with dark tousled upswept 1960s hair, a tiny sparkling stud earring and a dark turtleneck, seated in a dark movie theatre gazing up toward the upper LEFT at the off-screen cinema screen in awe, parted lips, a glint of reflected light in her open eye, elegant neck. Her large face in sharp profile occupies the center-right, her nose just right of center, eye at 60% width. Behind her, an unmistakable bright projector lamp high at far right casts a striking diagonal shaft of silver white light through dusty haze across the upper part of the frame toward the left behind her head. Deep in the shadowy background the soft out-of-focus silhouettes of other spectators and seats. Dramatic chiaroscuro, a beautiful bright sliver of reflected screen light sculpting her forehead, lashes, nose and cheek against dark velvety shadows. Authentic high-contrast silver gelatin print, luminous warm white highlights, rich blacks, palpable analogue grain, painterly optical softness, real human skin, an unposed poetic moment. No text, no graphic elements, no letterboxing, no film borders. An original fictional character.

## `src/assets/projectionist.avif`

Use case: photorealistic-natural. Create an original, arresting 1960s European art cinema still. Landscape 3:2 vintage black-and-white 35mm film photograph, edge to edge. Inside a dim projection booth, an adult male projectionist in a rolled sleeve white shirt seen in side silhouette from behind on the right, next to a monumental antique 35mm movie projector with its two big round film reels outlined in light. A narrow luminous shaft of projection light shoots toward the LEFT through dusty haze. Intimate candid composition, low angle, man's head and the reels silhouetted against the light, medium shot, dark foreground, evocative industrial details. Dramatic chiaroscuro. Authentic high-contrast silver gelatin print, luminous warm white highlights, rich blacks, palpable analogue grain, painterly optical softness. No text, no graphics, no letterboxing, no film borders. An original fictional character.

## `src/assets/auditorium.avif`

Use case: photorealistic-natural. Original 1960s European art cinema still. Landscape 3:2 vintage black-and-white 35mm film photograph, edge to edge. A wide symmetrical atmospheric shot from the back of a grand old Parisian cinema auditorium, looking down the center aisle, rows of empty velvet seats fading into the distance, a single small silhouette of a seated person halfway down, an enormous blank glowing white cinema screen at center with curtains on either side. Elegant art deco architecture with ornate ceiling and side balconies in darkness. Hazy light, delicate details and dramatic chiaroscuro. Authentic high-contrast silver gelatin print, luminous warm white highlights, rich blacks, palpable analogue grain, painterly optical softness. No text, no graphics, no letterboxing, no film borders.

## Exhibition studies

Three fictional studies created with built-in OpenAI ImageGen, encoded with sips at AVIF quality 70. The lobby reuses The Auditorium.

### src/assets/plaza.avif

Original 1960s European art cinema photograph, landscape 3:2 black and white silver gelatin print, luminous highlights, deep blacks, textured 35mm grain. A solitary man in a dark overcoat seen from behind dwarfed by towering office towers, crossing an empty rain-slick city plaza in mist, long reflection. High angle striking geometric shadows. Fictional subjects, no celebrities, text, borders or logos.

### src/assets/platform.avif

Original 1960s European art cinema photograph, landscape 3:2 black and white silver gelatin print, luminous highlights, deep blacks, textured 35mm grain. Intimate closeup, a woman inside a train and a man outside on the platform facing each other through rain-streaked glass, overlapping reflections, quiet longing. Fictional subjects, no celebrities, text, borders or logos.

### src/assets/studio.avif

Original 1960s European art cinema photograph, landscape 3:2 black and white silver gelatin print, luminous highlights, deep blacks, textured 35mm grain. A vintage motion picture camera on tripod silhouetted at left in an empty film studio, dramatic sharply defined diagonal shafts of sunlight from high windows through dusty air across the bare floor. Fictional subjects, no celebrities, text, borders or logos.

## Future media

Before adding TMDB, review current terms, attribution and branding requirements for the intended use. Keep provider metadata separate from media permissions. Record source URL, rights holder, allowed crops, territories, expiry and required credit per asset. Publish only cleared media with appropriate attributions, keep an original fallback and support removal.

## Phase 2 catalogue

Fictional fixtures reuse the six existing image studies. CSS provides poster typography and framing. No new decorative images or third-party film artwork were downloaded. Missing posters have a text fallback. The original auditorium covers failed backdrop requests.

Live images use normalized paths and runtime CDN widths from [configuration](https://developer.themoviedb.org/reference/configuration-details), following the [image guide](https://developer.themoviedb.org/docs/image-basics). The catalogue uses the secure image.tmdb.org host. The [official short logo](https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg) is stored unmodified at public/tmdb.svg. Credits and live catalogue views include attribution. Trailers link to YouTube or Vimeo without embedding or rehosting.

Review the [API terms](https://www.themoviedb.org/api-terms-of-use) and [FAQ](https://developer.themoviedb.org/docs/faq) before release. Permission to display data does not establish unrestricted rights to artwork. Confirm commercial status, cropping, retention, credits, third-party rights and removal procedures before public use. Keep poster exports and model training out of scope. See [integration notes](TMDB_INTEGRATION.md).

## Phase 2.1 · Film artwork

TMDB's [image guide](https://developer.themoviedb.org/docs/image-basics) specifies assembling URLs from the [configuration](https://developer.themoviedb.org/reference/configuration-details) and file path. Live configuration returned w300, w780, w1280 and original for backdrops, plus w92, w154, w185, w342, w500, w780 and original for posters.

Previously the backend discarded every nonnumeric size. At a 1440px viewport the 1296 × 350 panorama needs 2592 horizontal pixels at DPR 2. The 1280 × 720 download was stretched over twice its width in physical pixels. Computed styles showed centered cover cropping and no blur, filter or transform. The 3.7:1 desktop frame is unchanged. Live backdrops now align at 50% 22% above 600px to retain more headroom. Mobile keeps its centered 1.7:1 crop.

The API preserves original for backdrops only. A picture source selects it at 1423 CSS pixels or wider, or at 1138/949/712px for densities of at least 1.25/1.5/2 respectively. These thresholds approximate the 90vw slot crossing 1280 physical pixels. An original has no guaranteed dimensions, so it does not carry a fictional width descriptor. Smaller screens and failed originals use numeric srcset candidates. A failed second attempt retains the existing auditorium fallback. Detail posters prefer at least w500 when offered. Gallery and related posters remain lazy with responsive numeric candidates only.

### Live inspection, 17 December 2026

Actual decoded backdrop dimensions and response body sizes from Chromium at 1440px, 100% zoom, at both DPR 1 and 2. Values depend on the current artwork and CDN encoding.

| Film                    | Previous w1280        | Updated original       |
| ----------------------- | --------------------- | ---------------------- |
| Good Will Hunting (489) | 1280 × 720, 97,616 B  | 3840 × 2160, 392,650 B |
| Aashiqui 2 (192558)     | 1280 × 720, 106,660 B | 1280 × 720, 85,324 B   |
| Dune: Part Two (693134) | 1280 × 720, 61,922 B  | 3598 × 2024, 210,830 B |

Aashiqui 2 remains source-limited. Yeh Saali Aashiqui 2 (1511978) had neither poster nor backdrop. At 390px DPR 2 the three illustrated titles kept w780 (780 × 439) for a 343 × 202 slot. Desktop detail posters at 274 × 411 CSS pixels moved from w342 to w500 at DPR 1 and stayed w780 at DPR 2. WebKit confirmed the Good Will Hunting selections. Originals increase transfer and decode memory for large assets.

Local review captures and request records are in test-results-visual/ (ignored by Git). Open index.html for comparisons. Retain privately for review, without treating live artwork as redistributable project assets.

## Director’s Room

Ray’s [TMDB portrait](https://www.themoviedb.org/person/12160) is referenced in src/features/directors/registry.json. The essay uses the monochrome [Charulata](https://www.themoviedb.org/movie/35790) backdrop /hXYf2k0igWcfReM98949EVTfSgP.jpg from the live directing credits, framed at 2.15:1 to preserve the opera glasses. Posters and stills use the shared TMDB artwork component. No image binaries are bundled.

The thirteen portrait paths in src/features/directors/registry.json were checked against TMDB person records on 17 December 2026. The gallery uses the TMDB h632 variant with CSS grayscale. Opening portraits also offer original at high density. Refresh the references if TMDB replaces a portrait. Film imagery comes from movie credits via the existing Artwork component. No third-party image files are bundled. The six live review captures in test-results-visual/3b are private local documentation.

## Cinema Through Time

TMDB provided poster and backdrop paths for all forty landmarks on 17 December 2026. Only references are stored in src/features/timeline/films.json. Refresh this snapshot when artwork changes and review retention before release. Three w780 images introduce the exhibition. Panoramas and posters use the shared responsive Artwork component. Film artwork illustrates the selections and is not presented as documentary evidence of production. Era VIII uses the [TMDB dining-room still](https://image.tmdb.org/t/p/original/3DiMsjOhdybyStKcCyEnfeGTCwQ.jpg) from Fantastic Mr. Fox. A higher focal point keeps the puppets visible at 2.35:1, opening to 1.78:1 on mobile. Five private captures in test-results-visual/4a predate the expansion to forty.

The Phase 4A.1 strip uses TMDB’s colourised Savitri image /lYT3qK2gSureNUeHqRxnq3Pw7eU.jpg from Mayabazar (158023), labelled to distinguish it from the original monochrome photography. Era IX uses a monochrome image of Keerthy Suresh from Mahanati (459713), /ankByTJkkTVGYRBZuHcW9SXoFU1.jpg. Both paths reside in src/features/timeline/films.json.

## Cinematic Atlas

The [Natural Earth 1:110m land layer](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson) is [public domain](https://www.naturalearthdata.com/about/terms-of-use/). Converted to a locally served, border-free [SVG](../src/features/atlas/land.svg) on 17 December 2026. The equirectangular view maps longitude to 540 + 3λ and latitude to 255 − 3φ, rounds to whole units and drops repeated points and Antarctic geometry. Numbered controls connect to city coordinates with leader lines. No mapping service or runtime geometry library is used.

The introductory photographs in src/features/atlas/Atlas.tsx are TMDB backdrop references for Sita Ramam (894803), Chungking Express (11104) and Roma (426426). The galleries use the shared responsive Artwork component and [film manifests](ATLAS.md). All three entrance images, twelve hero backdrops and 72 posters were checked in live preview. No film images are bundled. Five private visual checks are in test-results-visual/4b.

## Personal Atlas and Museum Passport

`src/features/personal/countries.json` contains simplified SVG paths derived from [Natural Earth 1:50m Admin 0 Countries](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson) ([public domain](https://www.naturalearthdata.com/about/terms-of-use/)). The conversion omits Antarctica and uses the public Atlas projection at ten units per source pixel. Boundaries are illustrative. Historical credits and tiny territories may be available only by name. The public map remains unchanged.

The Passport reuses exhibition studies and existing TMDB portrait and backdrop references. The Atlas uses existing TMDB poster references from personal metadata. No new film imagery is bundled.

## Wrapped artwork

The retrospective uses existing TMDB references in local film metadata and filmmaker portraits in the museum registry. The browser compositor in `src/features/personal/print.ts` draws local typography, ornaments and the shared engraving geometry. No new assets are bundled. Optional film images use anonymous CORS requests to the existing TMDB image host. Missing or blocked images fall back to initials. TMDB attribution does not grant redistribution rights. Use the typography-only composition unless permitted to reproduce the images.
