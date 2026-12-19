import { placement, exportBoard } from '../moodboards/render'
import { project, defaults } from '../moodboards/creative'
import { image } from '../moodboards/board'
import type { Source } from '../colour/library'

export const formats = [
  [
    1,
    'Square',
    'A shape familiar from still photography. Try a portrait with equal room on both axes.',
  ],
  [
    1.19,
    'Early sound',
    'An optical soundtrack took space beside the picture on some early sound prints. Notice the narrow field.',
  ],
  [
    1.33,
    'Silent frame',
    'Close to four by three, a common early film proportion later familiar on television.',
  ],
  [
    1.37,
    'Academy',
    'A standard for sound projection in the studio era. Compare the space above faces with a wider matte.',
  ],
  [
    1.43,
    'Tall large format',
    'Used in selected IMAX presentations. Look for what height contributes to landscape.',
  ],
  [
    1.66,
    'European widescreen',
    'One of the early widescreen choices, associated with European theatrical projection.',
  ],
  [1.78, 'HD television', 'Approximately sixteen by nine, familiar from modern home screens.'],
  [
    1.85,
    'Flat widescreen',
    'A common theatrical format that grew out of widescreen projection in the 1950s.',
  ],
  [
    1.9,
    'Expanded digital frame',
    'Used in selected digital IMAX presentations. Compare vertical space with Scope.',
  ],
  [
    2,
    'Two to one',
    'A contemporary choice for films and series between flat widescreen and Scope.',
  ],
  [
    2.2,
    '70 mm widescreen',
    'Associated with spherical 70 mm projection. Try balancing foreground figures against a horizon.',
  ],
  [
    2.39,
    'Scope',
    'A modern cinema projection standard. Look at how much room two figures have between them.',
  ],
  [
    2.76,
    'Ultra-wide',
    'Associated with Ultra Panavision 70. Try arranging several centres of attention across a single line.',
  ],
] as const
export const studies = [
  [
    120467,
    1.37,
    'Switch between the tall and wide frames. How might changing the space around a symmetrical building signal a shift between periods of a story?',
  ],
  [
    157336,
    1.43,
    'Keep a human figure or a small object in view. What happens to its apparent scale when you take away the sky?',
  ],
  [
    947,
    2.2,
    'Try a low horizon, then a high one. Which part of the landscape seems to determine the journey?',
  ],
  [
    843,
    1.66,
    'Use the edge of a doorway or a wall as a second frame. How little of a room do you need to sense another person nearby?',
  ],
] as const
export const history = [
  [
    'Early cinema',
    'Many silent prints gave the picture roughly four units of width for three of height. The upper part of the image could hold a second plane of action.',
  ],
  [
    'Sound on film',
    'In the late 1920s, adding a soundtrack along a print’s edge narrowed some pictures to roughly 1.19:1.',
  ],
  [
    'Academy standard',
    'In 1932 the Academy standard reduced the picture height to settle on roughly 1.37:1 for sound films.',
  ],
  [
    'Widescreen',
    'In the 1950s theatres widened the view with projection masks or lenses that expanded an optically squeezed picture.',
  ],
  [
    'Large format',
    'Systems using 65 mm camera film and 70 mm release prints could carry a larger image. Film gauge alone cannot tell you the shape on screen.',
  ],
  [
    'At home',
    'Moving wide films to four-by-three televisions meant choosing between bars and losing part of the picture. Even a sixteen-by-nine screen needs bars for many films.',
  ],
  [
    'Digital projection',
    'Flat and Scope remain common presentation shapes. A camera sensor can record a larger area than the image delivered to the cinema.',
  ],
  [
    'Variable frames',
    'Some releases expand for selected sequences. Two venues can show different amounts of picture from the same production.',
  ],
]
export type Frame = { ratio: number; x: number; y: number; zoom: number; fit: boolean }
export const fresh = (ratio: number): Frame => ({ ratio, x: 50, y: 50, zoom: 100, fit: false })
export const ratioName = (r: number) => (r === 1 ? '1' : r.toFixed(2)) + ':1'
export function framing(canvas: HTMLCanvasElement, f: Frame) {
  const b = placement(canvas.width, canvas.height, f.ratio, 1, f)
  return { ...b, retained: f.fit ? 100 : (100 * f.ratio) / (b.width * b.height) }
}
export function studyProject(source: Source, title: string, f: Frame, palette?: string[]) {
  const item = image(source)
  if (item.kind !== 'Image') throw Error()
  const b = project(
    'Cinematic Wallpaper',
    [{ ...item, fit: f.fit, x: f.x, y: f.y, zoom: f.zoom, caption: false }],
    title,
  )
  if (palette) b.items.push({ kind: 'Palette', values: palette, hidden: true })
  b.format = 'Custom'
  b.background = '#171311'
  b.art!.custom = [Math.round(1200 * f.ratio), 1200]
  b.art!.effects = { ...defaults }
  return b
}
export function crop(canvas: HTMLCanvasElement, f: Frame) {
  if (f.fit) return canvas
  const b = framing(canvas, f)
  const out = document.createElement('canvas')
  out.height = Math.round(180 / Math.max(1, f.ratio))
  out.width = Math.round(out.height * f.ratio)
  const ctx = out.getContext('2d')
  if (!ctx) throw Error()
  ctx.drawImage(
    canvas,
    (b.left * out.width) / f.ratio,
    b.top * out.height,
    (b.width * out.width) / f.ratio,
    b.height * out.height,
  )
  return out
}
export async function comparison(
  canvas: HTMLCanvasElement,
  source: Source,
  title: string,
  frames: Frame[],
) {
  const out = document.createElement('canvas')
  out.width = 2560
  out.height = 1000
  const ctx = out.getContext('2d')
  if (!ctx) throw Error()
  await document.fonts.load('400 26px "IBM Plex Mono"')
  ctx.fillStyle = '#260609'
  ctx.fillRect(0, 0, out.width, out.height)
  frames.forEach((f, i) => {
    const h = Math.min(790, 1190 / f.ratio),
      w = h * f.ratio
    const x = i * 1280 + (1280 - w) / 2,
      y = 430 - h / 2
    const b = placement(canvas.width, canvas.height, w, h, f)
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()
    ctx.fillStyle = '#171311'
    ctx.fillRect(x, y, w, h)
    ctx.drawImage(canvas, x + b.left, y + b.top, b.width, b.height)
    ctx.restore()
    ctx.fillStyle = '#FFF0DC'
    ctx.font = '400 26px "IBM Plex Mono"'
    ctx.fillText(
      ratioName(f.ratio) +
        ' · ' +
        (f.fit ? 'Fit' : 'Crop') +
        ' · ' +
        framing(canvas, f).retained.toFixed(1) +
        '% retained',
      i * 1280 + 45,
      885,
    )
  })
  ctx.fillText(
    title +
      ' · Simulated framing · Cinematheque' +
      (source.mode === 'live' ? ' · Images via TMDB. Not endorsed or certified by TMDB.' : ''),
    45,
    960,
    2460,
  )
  const board = studyProject(source, title, frames[0]!)
  board.art!.custom = [out.width, out.height]
  await exportBoard(out, board)
}
