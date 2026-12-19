import { download } from '../personal/download'
import { hex, hsl } from './palette'
import type { Palette } from './library'

export const formats = ['PNG', 'JSON', 'CSS', 'Tailwind', 'HEX'] as const
export type Format = (typeof formats)[number]
const credit = 'Images via TMDB · This product is not endorsed or certified by TMDB.'
export async function exportPalette(p: Palette, format: Format, image?: HTMLCanvasElement) {
  const values = p.colours.map((c) => hex(c.rgb))
  const name =
    'cinematheque-' +
    p.name
      .trim()
      .replace(/[^\p{L}\p{N}-]+/gu, '-')
      .slice(0, 64)
  if (format !== 'PNG') {
    const { upload, ...reference } = p.source
    const data = {
      ...p,
      source: reference,
      version: 1,
      colours: p.colours.map((c) => ({ ...c, hex: hex(c.rgb), hsl: hsl(c.rgb) })),
    }
    const entries = values
      .map(
        (v, i) =>
          '  --' + (format === 'Tailwind' ? 'color-' : '') + 'cinema-' + (i + 1) + ': ' + v + ';',
      )
      .join('\n')
    const text =
      format === 'JSON'
        ? JSON.stringify(data, null, 2)
        : format === 'HEX'
          ? values.join('\n')
          : (format === 'CSS' ? ':root' : '@theme') + ' {\n' + entries + '\n}'
    const ext =
      format === 'JSON'
        ? 'json'
        : format === 'HEX'
          ? 'txt'
          : format === 'Tailwind'
            ? 'tailwind.css'
            : 'css'
    download(
      new Blob([text], { type: format === 'JSON' ? 'application/json' : 'text/plain' }),
      name + '.' + ext,
    )
    return
  }
  const canvas = document.createElement('canvas')
  canvas.width = 1800
  canvas.height = image ? 1740 : 1060
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error()
  await Promise.all(
    ['500 105px "Cormorant Garamond"', '400 30px "IBM Plex Mono"'].map((f) =>
      document.fonts.load(f),
    ),
  ).catch(() => undefined)
  ctx.fillStyle = '#260609'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#fff0dc'
  ctx.font = '400 30px "IBM Plex Mono", monospace'
  ctx.fillText('CINEMATHEQUE     /     THE COLOUR OF CINEMA', 90, 100)
  ctx.font = '500 105px "Cormorant Garamond", serif'
  ctx.fillText(p.source.film?.title ?? p.name, 90, 238, 1620)
  ctx.font = '400 30px "IBM Plex Mono", monospace'
  ctx.fillText(
    [p.source.film?.year, p.source.film && p.name].filter(Boolean).join('   /   '),
    90,
    315,
    1620,
  )
  if (image) {
    const scale = Math.min(1620 / image.width, 640 / image.height)
    ctx.drawImage(
      image,
      900 - (image.width * scale) / 2,
      680 - (image.height * scale) / 2,
      image.width * scale,
      image.height * scale,
    )
  }
  const y = image ? 1060 : 380
  const width = 1620 / values.length
  values.forEach((v, i) => {
    ctx.fillStyle = v
    ctx.fillRect(90 + i * width, y, Math.ceil(width), 400)
    ctx.fillStyle = '#fff0dc'
    ctx.fillText(v, 90 + i * width, y + 65 + 400, width - 8)
  })
  ctx.fillStyle = '#b69a68'
  ctx.fillText(
    image && p.source.mode === 'live' ? credit : 'CINEMATHEQUE     /     THE ART OF STORYTELLING',
    90,
    canvas.height - 85,
    1620,
  )
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw Error()
  download(blob, name + '.png')
}
