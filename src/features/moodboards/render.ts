import { sizes, type Board, type Item } from './board'
import { dimensions } from './creative'
import { grade } from './effects'
import { download } from '../personal/download'

export const external = (b: Board) =>
  b.items.some((v) => v.kind === 'Image' && v.source.mode === 'live')
const footer = (b: Board) =>
  external(b) && b.art?.format !== 'Cinematic Wallpaper' && !b.art?.minimal
export const resolution = (b: Board) => dimensions(b) ?? sizes[b.format]
type Box = { x: number; y: number; w: number; h: number }
function split(box: Box, count: number, gap: number, across: boolean, first = 1 / count): Box[] {
  const length = across ? box.w : box.h
  gap = Math.min(gap, length / (count + 1))
  const space = length - (count - 1) * gap
  let start = across ? box.x : box.y
  return Array.from({ length: count }, (_, i) => {
    const span = space * (i === 0 ? first : (1 - first) / (count - 1))
    const cell = across ? { ...box, x: start, w: span } : { ...box, y: start, h: span }
    start += span + gap
    return cell
  })
}
export function geometry(b: Board) {
  const [width, height] = resolution(b)
  const n = b.items.length
  const factor = b.art ? Math.min(width, height) / 1080 : 1
  const margin = b.margin * factor
  const area = {
    x: margin,
    y: margin,
    w: width - 2 * margin,
    h: height - 2 * margin - (footer(b) ? 40 : 0),
  }
  if (!n) return []
  const gap = Math.min(b.gap * factor, Math.min(area.w, area.h) / (n + 2))
  function grid(box: Box, count: number, cols: number) {
    const rows = Math.ceil(count / cols)
    return split(box, rows, gap, false).flatMap((row, i) =>
      split(row, Math.min(cols, count - i * cols), gap, true),
    )
  }
  const wide = width > height
  const a = b.art
  if (a) {
    const t = a.treatment
    if (a.format === 'Film Strip' || t === 'Analogue film') return split(area, n, gap, !a.vertical)
    if (a.format === 'Personal Top Four') return grid(area, n, 2)
    if (n === 1) return [area]
    if (t === 'Full-bleed cinematic' || (a.format === 'Cinematic Wallpaper' && b.margin === 0)) {
      const photos = b.items.filter((v) => v.kind === 'Image').length
      if (photos) {
        const scenes = grid(area, photos, Math.min(photos, wide ? 3 : 2))
        const bottom = { ...area, y: area.y + area.h * 0.58, h: area.h * 0.4 }
        const overlays = grid(bottom, n - photos, Math.min(3, Math.max(1, n - photos)))
        return b.items.map((v) => (v.kind === 'Image' ? scenes.shift()! : overlays.shift()!))
      }
    }
    if (t === 'Typography-first') {
      const type = b.items.filter((v) => v.kind === 'Text').length
      if (type && type < n) {
        const [top, rest] = split(area, 2, gap, false, 0.34)
        const titles = grid(top!, type, Math.ceil(type / 3))
        const scenes = grid(rest!, n - type, Math.min(3, n - type))
        return b.items.map((v) => (v.kind === 'Text' ? titles.shift()! : scenes.shift()!))
      }
    }
    if (t === 'Vintage theatrical') {
      const [hero, foot] = split(area, 2, gap, false, 0.72)
      return [hero!, ...grid(foot!, n - 1, Math.min(4, n - 1))]
    }
    if (t === 'Museum exhibition') {
      const [left, right] = split(area, 2, gap, true, 0.38)
      return [left!, ...grid(right!, n - 1, Math.ceil((n - 1) / 4))]
    }
    if (t === 'Colour study') {
      const strips = b.items.filter((v) => v.kind === 'Palette').length
      if (strips && strips < n) {
        const [main, strip] = split(area, 2, gap, wide, 0.69)
        const others = grid(main!, n - strips, Math.ceil((n - strips) / 2))
        const bands = grid(strip!, strips, Math.ceil(strips / 3))
        return b.items.map((v) => (v.kind === 'Palette' ? bands.shift()! : others.shift()!))
      }
    }
  }
  if (n === 1) return [area]
  switch (b.layout) {
    case 'The Diptych':
    case 'The Triptych': {
      const columns = b.layout === 'The Diptych' ? 2 : 3
      if (!wide && width !== height && n <= columns) return split(area, n, gap, false)
      return grid(area, n, columns)
    }
    case 'The Editorial Spread': {
      const [main, rest] = split(area, 2, gap, wide, n <= 4 ? 0.59 : 0.44)
      return [main!, ...grid(rest!, n - 1, wide ? Math.ceil((n - 1) / 4) : Math.min(n - 1, 4))]
    }
    case 'The Colour Study': {
      const [main, rest] = split(area, 2, gap, false, n <= 4 ? 0.66 : 0.48)
      return [main!, ...grid(rest!, n - 1, Math.min(n - 1, 3))]
    }
    case 'The Contact Sheet':
      return grid(area, n, wide ? Math.min(n, 4) : n < 6 ? 2 : 3)
    case 'The Scrapbook':
      return grid(area, n, wide ? 3 : 2)
    default:
      return grid(area, n, Math.max(1, Math.round(Math.sqrt((n * area.w) / area.h))))
  }
}
const serif = '"Cormorant Garamond"',
  mono = '"IBM Plex Mono"'
function typeface(item: Extract<Item, { kind: 'Text' }>, size: number) {
  const family =
    item.preset === 'Caption'
      ? mono
      : ['Personal note', 'Text'].includes(item.preset)
        ? 'Inter'
        : serif
  return (
    (['Quotation', 'Subtitle'].includes(item.preset) ? 'italic ' : '') +
    (family === serif ? '500 ' : '400 ') +
    size +
    'px ' +
    family
  )
}
export async function fonts(board: Board) {
  const faces = new Set(
    board.items.flatMap((item) => (item.kind === 'Text' ? [typeface(item, item.size)] : [])),
  )
  if (board.items.some((i) => i.kind === 'Image')) faces.add('400 24px ' + mono)
  for (const font of faces)
    if (!(await document.fonts.load(font)).length)
      throw Error('Local typography unavailable. Retry before exporting.')
}
function words(
  ctx: CanvasRenderingContext2D,
  item: Extract<Item, { kind: 'Text' }>,
  w: number,
  h: number,
) {
  let size = item.size
  let lines: string[] = []
  do {
    ctx.font = typeface(item, size)
    lines = []
    for (const part of item.content.split('\n')) {
      let line = ''
      for (const word of part.split(/\s+/)) {
        const next = line ? line + ' ' + word : word
        if (line && ctx.measureText(next).width > w * 0.92) {
          lines.push(line)
          line = word
        } else line = next
      }
      lines.push(line)
    }
    if (lines.length * size * 1.18 < h * 0.94) break
    size *= 0.9
  } while (size > 3)
  ctx.fillStyle = item.ink
  ctx.textAlign = item.align
  ctx.textBaseline = 'middle'
  lines.forEach((line, i) =>
    ctx.fillText(
      line,
      item.align === 'left' ? w * 0.04 : item.align === 'right' ? w * 0.96 : w / 2,
      h / 2 + (i - (lines.length - 1) / 2) * size * 1.18,
      w * 0.92,
    ),
  )
}
export function placement(
  iw: number,
  ih: number,
  w: number,
  h: number,
  frame: { x: number; y: number; zoom: number; fit?: boolean },
) {
  const scale = frame.fit ? Math.min(w / iw, h / ih) : (Math.max(w / iw, h / ih) * frame.zoom) / 100
  const width = iw * scale,
    height = ih * scale
  return { width, height, left: ((w - width) * frame.x) / 100, top: ((h - height) * frame.y) / 100 }
}
export function paint(canvas: HTMLCanvasElement, b: Board, images: Map<string, HTMLCanvasElement>) {
  const [width, height] = resolution(b)
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('The browser could not prepare this canvas.')
  ctx.fillStyle = b.background
  ctx.fillRect(0, 0, width, height)
  const bounds = geometry(b)
  const factor = b.art ? Math.min(width, height) / 1080 : 1
  let rank = 0
  b.items.forEach((item, i) => {
    const { x, y, w, h } = bounds[i]!
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    if (!b.art && b.layout === 'The Scrapbook') {
      ctx.translate(w / 2, h / 2)
      ctx.rotate(i % 2 ? 0.036 : -0.045)
      ctx.scale(0.91, 0.91)
      ctx.translate(-w / 2, -h / 2)
      ctx.beginPath()
      ctx.rect(0, 0, w, h)
      ctx.clip()
    }
    if (item.kind === 'Image') {
      const picture = images.get(item.source.path)
      if (picture) {
        const pos = placement(picture.width, picture.height, w, h, item)
        ctx.globalAlpha = (item.opacity ?? 100) / 100
        ctx.drawImage(picture, pos.left, pos.top, pos.width, pos.height)
        ctx.globalAlpha = 1
        const art = b.art
        if (art) grade(ctx, x, y, w, h, art)
        rank++
        if (art?.treatment === 'Analogue film' || art?.format === 'Film Strip') {
          const short = Math.min(w, h),
            step = Math.min(44 * factor, short * 0.13),
            across = art.vertical
          ctx.fillStyle = '#171311'
          for (const side of [0, 1]) {
            const offset = side * ((across ? w : h) - step * 0.55)
            if (across) ctx.fillRect(offset, 0, step * 0.55, h)
            else ctx.fillRect(0, offset, w, step * 0.55)
            ctx.fillStyle = '#FFF0DC'
            for (let pos = step * 0.25; pos < (across ? h : w); pos += step) {
              if (across) ctx.fillRect(offset + step * 0.12, pos, step * 0.31, step * 0.46)
              else ctx.fillRect(pos, offset + step * 0.12, step * 0.46, step * 0.31)
            }
            ctx.fillStyle = '#171311'
          }
        }
        const f = item.source.film
        if (!art?.minimal && item.caption && b.captions) {
          const title = [item.title !== false && f?.title, item.year !== false && f?.year]
            .filter(Boolean)
            .join(' · ')
          const lines = [
            title,
            Object.values(item.credits ?? {})
              .filter(Boolean)
              .join(' · '),
            item.custom,
          ].filter((v): v is string => !!v)
          if (lines.length) {
            const size = Math.min(25 * factor, h * 0.09, w * 0.065)
            const pad = art?.format === 'Film Strip' ? 0.1 * h : 0
            ctx.fillStyle = 'rgba(23,19,17,.8)'
            ctx.fillRect(
              0,
              h - size * (lines.length * 1.35 + 0.85) - pad,
              w,
              size * (lines.length * 1.35 + 0.85),
            )
            ctx.fillStyle = art?.ink ?? '#FFF0DC'
            ctx.font = '400 ' + size + 'px ' + mono
            lines.forEach((line, k) =>
              ctx.fillText(
                line,
                w * 0.05,
                h - size * ((lines.length - k - 1) * 1.35 + 0.77) - pad,
                w * 0.9,
              ),
            )
          }
        }
        if (art?.ranking && !art.minimal) {
          const size = Math.min(65 * factor, w * 0.14, h * 0.14)
          ctx.fillStyle = '#171311'
          ctx.fillRect(0, 0, size * 1.75, size * 1.4)
          ctx.fillStyle = art.ink
          ctx.font = '400 ' + size + 'px ' + mono
          ctx.fillText(String(rank).padStart(2, '0'), size * 0.23, size)
        }
      }
    } else if (item.kind === 'Text') {
      const hierarchy =
        b.art?.treatment === 'Typography-first'
          ? 1.45
          : b.art?.treatment === 'Minimalist editorial'
            ? 0.78
            : 1
      words(ctx, { ...item, size: item.size * factor * hierarchy }, w, h)
    } else if (item.kind === 'Divider') {
      ctx.fillStyle = item.ink
      ctx.fillRect(0, h / 2 - 2, w, 4)
    } else {
      const horizontal = w >= h
      const span = (horizontal ? w : h) / item.values.length
      item.values.forEach((colour, k) => {
        ctx.fillStyle = colour
        if (item.shape === 'Circles') {
          ctx.beginPath()
          ctx.arc(
            horizontal ? (k + 0.5) * span : w / 2,
            horizontal ? h / 2 : (k + 0.5) * span,
            Math.min(span, w, h) * 0.46,
            0,
            Math.PI * 2,
          )
          ctx.fill()
          return
        }
        if (item.shape === 'Steps') {
          const height = (h * (k + 1)) / item.values.length
          ctx.fillRect((w * k) / item.values.length, h - height, w / item.values.length + 1, height)
          return
        }
        ctx.fillRect(
          horizontal ? k * span : 0,
          horizontal ? 0 : k * span,
          horizontal ? span + 1 : w,
          horizontal ? h : span + 1,
        )
      })
    }
    if (b.art?.border) {
      ctx.strokeStyle = b.art.ink
      ctx.lineWidth = 2 * b.art.border * factor
      ctx.strokeRect(0, 0, w, h)
    }
    ctx.restore()
  })
  if (footer(b)) {
    ctx.fillStyle = '#260609'
    ctx.fillRect(0, height - 39, width, 39)
    ctx.fillStyle = '#FFF0DC'
    ctx.font = '400 17px ' + mono
    ctx.fillText(
      'CINEMATHEQUE   /   Images via TMDB · This product is not endorsed or certified by TMDB.',
      22,
      height - 14,
      width - 44,
    )
  }
}
export async function exportBoard(canvas: HTMLCanvasElement, b: Board, jpeg = false, quality = 92) {
  const ctx = canvas.getContext('2d')
  if (!ctx || canvas.width !== resolution(b)[0] || canvas.height !== resolution(b)[1])
    throw Error('Wait for the preview to finish.')
  const background = parseInt(b.background.slice(1), 16)
  let visible = false
  const end = canvas.height - (footer(b) ? 40 : 0)
  for (let y = 0; y < end && !visible; y += 64) {
    const pixels = ctx.getImageData(0, y, canvas.width, Math.min(end - y, 64)).data
    for (let i = 0; i < pixels.length; i += 4) {
      if (
        pixels[i + 3] &&
        ((pixels[i]! << 16) | (pixels[i + 1]! << 8) | pixels[i + 2]!) !== background
      ) {
        visible = true
        break
      }
    }
  }
  if (!visible) throw Error('Nothing is visible against this background.')
  const mime = jpeg ? 'image/jpeg' : 'image/png'
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, mime, quality / 100),
  )
  if (!blob?.size || blob.type !== mime)
    throw Error('Image encoding failed. Try a smaller resolution.')
  download(
    blob,
    'cinematheque-' +
      b.title.replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 64) +
      (jpeg ? '.jpg' : '.png'),
  )
}
