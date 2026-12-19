import type { Art } from './creative'
type Context = CanvasRenderingContext2D
// Work on shallow strips of the rendered crop. Original decoded photographs stay untouched.
export function grade(ctx: Context, x: number, y: number, w: number, h: number, art: Art) {
  const e = art.effects
  const mono = e.Monochrome / 100,
    sepia = e.Sepia / 100,
    temp = e.Temperature * 0.42,
    contrast = e.Contrast / 100,
    brightness = e.Brightness / 100,
    sat = e.Saturation / 100
  if (mono || sepia || temp || e.Grain || contrast !== 1 || brightness !== 1 || sat !== 1) {
    let seed = 7107
    const left = Math.ceil(x),
      width = Math.floor(x + w) - left
    for (let top = Math.ceil(y); top < Math.floor(y + h); top += 64) {
      const strip = ctx.getImageData(left, top, width, Math.min(64, Math.floor(y + h) - top))
      const pixels = strip.data
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i]!,
          g = pixels[i + 1]!,
          b = pixels[i + 2]!
        const l = r * 0.2126 + g * 0.7152 + b * 0.0722
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        const grain = (seed / 4294967296 - 0.5) * e.Grain * 0.82
        const base = (l * brightness - 128) * contrast + 128 + grain
        const scale = (1 - mono) * (1 - sepia) * sat * contrast * brightness
        pixels[i] = base + (r - l) * scale + temp + sepia * l * 0.23
        pixels[i + 1] = base + (g - l) * scale + sepia * l * 0.06
        pixels[i + 2] = base + (b - l) * scale - temp - sepia * l * 0.24
      }
      ctx.putImageData(strip, left, top)
    }
  }
  if (e.Gradient) {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, art.from)
    g.addColorStop(1, art.to)
    ctx.save()
    ctx.globalAlpha = e.Gradient / 100
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }
  if (e.Vignette) {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2)
    g.addColorStop(0.27, 'transparent')
    g.addColorStop(1, 'rgba(0,0,0,' + e.Vignette / 100 + ')')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
  if (art.shade) {
    const g = ctx.createLinearGradient(0, 0, w * 0.48, 0)
    g.addColorStop(0, 'rgba(0,0,0,.75)')
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
}
