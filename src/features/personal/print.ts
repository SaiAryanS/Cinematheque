import { imageBase } from '../films/imageSources'
import { shapes } from './Engraving'
import type { analyse } from './analysis'
export const templates = {
  'cinematic-dna': 'Cinematic DNA',
  'annual-dna': 'Annual DNA',
  wrapped: 'Cinematic Wrapped',
  films: 'Films of the Year',
  passport: 'Museum Passport',
  exhibition: 'Personal Exhibition',
}
export type Template = keyof typeof templates
export type Print = {
  kind: Template
  title: string
  subtitle: string
  name: string
  edition: string
  height: number
  theme: string
  stats: readonly (readonly [string, string])[]
  images: {
    title: string
    path?: string | null
    wide: boolean
    explicit?: boolean
    alternate?: string | null
  }[]
  data?: ReturnType<typeof analyse>
  ratings: boolean
  art: boolean
}
type Context = CanvasRenderingContext2D
const serif = '"Cormorant Garamond"',
  mono = '"IBM Plex Mono"'
export async function photograph(path: string, size: string, parent: AbortSignal) {
  const base = imageBase(path)
  if (!base) throw Error('Invalid TMDB artwork path')
  parent.throwIfAborted()
  const controller = new AbortController()
  const abort = () => controller.abort()
  parent.addEventListener('abort', abort, { once: true })
  const timeout = setTimeout(abort, 7000)
  const { signal } = controller
  let url: string | undefined
  try {
    // Only a CORS-readable response can become a local image for the canvas.
    const response = await fetch(base + size + path, {
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal,
    })
    if (!response.ok) throw Error('TMDB image unavailable (HTTP ' + response.status + ')')
    if (!response.headers.get('content-type')?.startsWith('image/'))
      throw Error('TMDB returned a non-image response')
    const blob = await response.blob()
    signal.throwIfAborted()
    if (!blob.size) throw Error('Empty image response')
    const src = URL.createObjectURL(blob)
    url = src
    // Wait for the load event instead of relying on Safari's Image.decode promise.
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      const cancel = () => {
        img.removeAttribute('src')
        reject(Error('Image loading cancelled'))
      }
      signal.addEventListener('abort', cancel, { once: true })
      img.onload = img.onerror = () => {
        signal.removeEventListener('abort', cancel)
        img.onload = img.onerror = null
        if (img.naturalWidth && img.naturalHeight) resolve(img)
        else reject(Error('Image could not be decoded'))
      }
      img.src = src
    })
  } catch (error) {
    parent.throwIfAborted()
    if (signal.aborted) throw Error('Image request timed out')
    if (error instanceof TypeError) throw Error('Network or cross-origin request failed')
    throw error
  } finally {
    if (url) URL.revokeObjectURL(url)
    clearTimeout(timeout)
    parent.removeEventListener('abort', abort)
  }
}
function reason(error: unknown) {
  if (error instanceof DOMException && error.name === 'SecurityError')
    return 'Cross-origin artwork blocked by the browser'
  return error instanceof Error ? error.message : 'Image unavailable'
}
function circle(ctx: Context, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.stroke()
}
function engraving(ctx: Context, data: ReturnType<typeof analyse>, ratings: boolean) {
  const { sectors, nodes, count, decades } = shapes(data, ratings)
  ctx.lineWidth = 1.2
  for (const r of [65, 70, 248, 253, 277, 281]) circle(ctx, 0, 0, r)
  decades.forEach(([, g], i) => {
    ctx.lineWidth =
      0.6 +
      (Math.min(4, 34 / decades.length) * g.count) / Math.max(...decades.map((d) => d[1].count))
    circle(ctx, 0, 0, 12 + (48 * (i + 0.5)) / decades.length)
  })
  ctx.lineWidth = 1.1
  for (const sector of sectors) {
    ctx.stroke(new Path2D(sector.lines))
    ctx.save()
    ctx.rotate(sector.angle)
    ctx.fillRect(0, -sector.size, 1, sector.size - 71)
    ctx.restore()
  }
  for (const { a, r } of nodes) {
    ctx.save()
    ctx.rotate(a)
    ctx.translate(0, -265)
    circle(ctx, 0, 0, r + 3)
    ctx.rotate(Math.PI / 4)
    ctx.fillRect(-r * 0.7, -r * 0.7, 1.4 * r, 1.4 * r)
    ctx.restore()
  }
  for (let i = 0; i < count; i++) {
    ctx.rotate((Math.PI * 2) / count)
    ctx.fillRect(-1, -296, 2, 13)
  }
}
export async function renderPrint(
  canvas: HTMLCanvasElement,
  p: Print,
  signal: AbortSignal,
  plain: boolean,
  progress: (message: string) => void = () => {},
) {
  const font = plain ? 'Georgia' : serif,
    record = plain ? 'monospace' : mono
  if (!plain) {
    const loaded = await Promise.all(
      ['500 80px ' + serif, 'italic 500 42px ' + serif, '28px ' + mono, '32px Inter'].map((s) =>
        document.fonts.load(s),
      ),
    )
    if (loaded.some((f) => !f.length)) throw Error('Fonts unavailable')
    await document.fonts.ready
  }
  signal.throwIfAborted()
  const warnings: string[] = []
  if (p.art) progress('Loading artwork…')
  const images = await Promise.all(
    p.images.map(async (frame, index) => {
      if (!p.art) return null
      const { path, alternate, wide, title } = frame
      if (!path) {
        warnings[index] = title + ' · No artwork on file'
        return null
      }
      try {
        return await photograph(path, wide ? 'w1280' : 'w780', signal)
      } catch (error) {
        signal.throwIfAborted()
        try {
          // One bounded fallback to the other artwork or a smaller Library size.
          const size = alternate ? (wide ? 'w780' : 'w1280') : wide ? 'w780' : 'w500'
          const img = await photograph(alternate || path, size, signal)
          if (alternate && frame.explicit)
            warnings[index] =
              title +
              (wide
                ? ' · Backdrop unavailable. Using poster.'
                : ' · Poster unavailable. Using backdrop.')
          return img
        } catch (fallback) {
          signal.throwIfAborted()
          warnings[index] =
            title +
            ' · ' +
            reason(error) +
            (reason(error) === reason(fallback) ? '' : ' / ' + reason(fallback))
          return null
        }
      }
    }),
  )
  signal.throwIfAborted()
  progress('Rendering composition…')
  // Allow the status update and any pending format change before synchronous drawing.
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
  signal.throwIfAborted()
  let included = 0
  const style = getComputedStyle(canvas)
  const color = style.getPropertyValue('--foil').trim(),
    ground = style.getPropertyValue('--cloth').trim()
  if (!color || !ground) throw Error('Print theme unavailable')
  const h = p.height,
    story = h === 1920,
    square = h === 1080
  canvas.width = 1080
  canvas.height = h
  const context = canvas.getContext('2d')
  if (!context) throw Error('Canvas unavailable')
  const ctx = context
  ctx.fillStyle = ground
  ctx.fillRect(0, 0, 1080, h)
  ctx.fillStyle = ctx.strokeStyle = color
  // A fixed stipple stays identical between preview and download.
  ctx.globalAlpha = 0.055
  for (let i = 0; i < 15000; i++)
    ctx.fillRect((i * 197) % 1080, Math.floor((Math.sin(i * 39.1) + 1) * h * 0.5), 1.5, 1.5)
  ctx.globalAlpha = 1
  const top = story ? 189 : square ? 64 : 88,
    bottom = h - (story ? 200 : 70)
  ctx.lineWidth = 2
  ctx.strokeRect(36, top - 35, 1008, bottom - top + 78)
  if (p.kind === 'films' || p.kind === 'wrapped') {
    for (let y = top; y < bottom; y += 36) for (const x of [49, 1019]) ctx.fillRect(x, y, 12, 17)
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    max = 900,
    face = font,
    italic = false,
  ) {
    let s = Array.from(value).slice(0, 500).join('').replace(/\s+/g, ' ').trim()
    function set() {
      ctx.font = (italic ? 'italic ' : '') + (face === font ? '500 ' : '') + size + 'px ' + face
    }
    set()
    while (ctx.measureText(s).width > max && size > 24) {
      size--
      set()
    }
    if (ctx.measureText(s).width > max) {
      const chars = Array.from(s).slice(0, 150)
      while (chars.length && ctx.measureText(chars.join('') + '…').width > max) chars.pop()
      s = chars.join('') + '…'
    }
    ctx.fillText(s, x, y, max)
  }
  function heading(
    value: string,
    x: number,
    y: number,
    width: number,
    size: number,
    italic = false,
  ) {
    const words = Array.from(value).slice(0, 500).join('').trim().split(/\s+/)
    ctx.font = (italic ? 'italic ' : '') + '500 ' + size + 'px ' + font
    if (words.length === 1 || ctx.measureText(value).width <= width) {
      text(value, x, y, size, width, font, italic)
      return
    }
    // Fit two balanced lines inside the original title band.
    let cut = 1,
      best = Infinity
    for (let i = 1; i < words.length; i++) {
      const longest = Math.max(
        ctx.measureText(words.slice(0, i).join(' ')).width,
        ctx.measureText(words.slice(i).join(' ')).width,
      )
      if (longest < best) {
        best = longest
        cut = i
      }
    }
    const line = Math.max(24, Math.min(size * 0.64, (size * width) / best))
    text(words.slice(0, cut).join(' '), x, y - line * 0.55, line, width, font, italic)
    text(words.slice(cut).join(' '), x, y + line * 0.55, line, width, font, italic)
  }
  function rule(y: number) {
    ctx.fillRect(78, y, 924, 1.5)
  }
  text(
    'C I N E M A T H E Q U E    /    ' + templates[p.kind].toUpperCase(),
    540,
    top + 13,
    25,
    910,
    record,
  )
  rule(top + 52)
  text(p.edition, 540, top + 93, 27, 900, record)
  const titleY = top + (story ? 216 : square ? 166 : 188)
  heading(p.title, 540, titleY, 888, story ? 106 : square ? 76 : 92, p.kind === 'exhibition')
  if (p.subtitle)
    text(
      p.subtitle,
      540,
      titleY + (story ? 110 : square ? 82 : 94),
      story ? 45 : 36,
      894,
      font,
      true,
    )
  const start =
    titleY + (p.subtitle ? (story ? 165 : square ? 120 : 138) : story ? 104 : square ? 79 : 90)
  const rows = Math.ceil(p.stats.length / 3),
    line = story ? 132 : square ? 87 : 105
  const end = bottom - 85
  const leadStats = p.kind === 'wrapped' && rows > 0
  const statsTop = leadStats ? start : end - rows * line
  const artTop = leadStats ? start + rows * line + 24 : start
  const artEnd = leadStats ? end : statsTop
  const cy = (artTop + artEnd) / 2,
    space = artEnd - artTop
  if (p.data) {
    const supported =
      ['Genres', 'Release decade', 'Production countries'].some((k) => p.data?.ranked(k).length) ||
      p.data.ranked('Directors').some(([, g]) => g.count >= 2)
    if (supported) {
      ctx.save()
      ctx.translate(540, cy)
      const scale = Math.min(p.kind === 'annual-dna' ? 735 : 905, space) / 612
      ctx.scale(scale, scale)
      engraving(ctx, p.data, p.ratings)
      ctx.restore()
      if (p.kind === 'annual-dna') {
        // Split the diary year across the margins of the annual engraving.
        const year = p.edition.slice(0, 4)
        text(year.slice(0, 2), 124, cy, 34, 70, record)
        text(year.slice(2), 956, cy, 34, 70, record)
      }
    } else {
      rule(cy - 68)
      text('Awaiting film details', 540, cy, 62, 840, font, true)
      rule(cy + 68)
    }
  } else if (p.kind === 'passport') {
    ctx.save()
    ctx.translate(540, cy)
    ctx.rotate(-0.095)
    const r = Math.min(398, space * 0.46)
    for (const scale of [1, 0.96, 0.71, 0.67]) circle(ctx, 0, 0, r * scale)
    for (let i = 0; i < 72; i++) {
      ctx.rotate(Math.PI / 36)
      ctx.fillRect(-1, -r * 0.92, 2, i % 6 ? 8 : 22)
    }
    text('✦', 0, -r * 0.34, r * 0.25)
    text('ADMIT ONE', 0, 0, r * 0.22, r * 1.28, record)
    text('PRIVATE ARCHIVE', 0, r * 0.3, r * 0.105, r * 1.25, record)
    ctx.restore()
  } else if (p.images.length) {
    const count = p.images.length
    if (!p.art) {
      const row = Math.min(space / count, story ? 235 : 155)
      const origin = cy - (row * count) / 2
      p.images.forEach((image, i) => {
        const y = origin + row * (i + 0.5)
        if (i) rule(y - row / 2)
        text(String(i + 1).padStart(2, '0'), 132, y, 27, 70, record)
        heading(
          image.title,
          588,
          y,
          790,
          Math.min(row * 0.52, story ? 90 : 74),
          p.kind !== 'wrapped',
        )
      })
    } else {
      const stacked = count > 2 && (story || (!square && p.kind === 'films'))
      const cols = stacked ? 2 : count
      const cellW = 910 / cols,
        cellH = space / (stacked ? 2 : 1)
      p.images.forEach((image, i) => {
        const x = stacked && count === 3 && i === 2 ? 540 : 85 + cellW * ((i % cols) + 0.5)
        const y = artTop + Math.floor(i / cols) * cellH
        const img = images[i]
        const ratio = img ? img.naturalWidth / img.naturalHeight : image.wide ? 16 / 9 : 2 / 3
        const available = cellH - 80
        const width = Math.min(cellW - 22, available * ratio, img?.naturalWidth ?? Infinity),
          height = width / ratio
        const left = x - width / 2,
          up = y + (available - height) / 2 + 6
        let drawn = false
        if (img) {
          ctx.save()
          try {
            if (p.theme === 'silver') ctx.filter = 'grayscale(100%)'
            ctx.drawImage(img, left, up, width, height)
            drawn = true
            included++
          } catch (error) {
            warnings[i] = image.title + ' · ' + reason(error)
          } finally {
            ctx.restore()
          }
        }
        if (!drawn) {
          text('✦', x, up + height * 0.4, Math.min(64, height / 4), width)
          text(
            'FRAME ' + String(i + 1).padStart(2, '0'),
            x,
            up + height * 0.65,
            24,
            width - 12,
            record,
          )
        }
        ctx.strokeRect(left - 4, up - 4, width + 8, height + 8)
        heading(image.title, x, Math.min(y + cellH - 36, up + height + 46), cellW - 21, 38)
      })
    }
  } else if (p.kind !== 'films') {
    rule(cy - 76)
    text(
      p.kind === 'exhibition' ? 'Curatorial collection' : 'A diary of screenings',
      540,
      cy,
      story ? 85 : 66,
      855,
      font,
      true,
    )
    rule(cy + 76)
  }
  if (rows) rule(statsTop + 5)
  p.stats.forEach(([key, value], i) => {
    const row = Math.floor(i / 3),
      n = Math.min(3, p.stats.length - row * 3)
    const x = 75 + (930 * ((i % 3) + 0.5)) / n,
      y = statsTop + 10 + row * line
    text(value, x, y + line * 0.35, square ? 42 : 54, 930 / n - 14)
    text(key.toUpperCase(), x, y + line * 0.765, 23, 930 / n - 12, record)
  })
  rule(bottom - 68)
  text(p.name || 'The Art of Storytelling', 540, bottom - 29, 34, 890, font, true)
  text(
    included > 0
      ? 'Images via TMDB · This product is not endorsed or certified by TMDB.'
      : 'CINEMATHEQUE    ✦    PERSONAL ARCHIVE',
    540,
    bottom + 13,
    20,
    915,
    plain ? 'sans-serif' : 'Inter',
  )
  return { warnings: warnings.filter(Boolean), included, center: (100 * cy) / h }
}
