export type RGB = [number, number, number]
export type Swatch = { rgb: RGB; coverage: number | null; locked: boolean; sampled: boolean }
export type Analysis = {
  colours: Swatch[]
  temperature: number[]
  saturation: number[]
  lightness: number[]
  accent?: RGB
}
export const hex = (rgb: RGB) =>
  '#' +
  rgb
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
export function hsl([r, g, b]: RGB): RGB {
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min,
    l = (max + min) / 510
  const h = !d ? 0 : max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d
  return [(h * 60 + 360) % 360, d ? (100 * d) / (255 - Math.abs(max + min - 255)) : 0, l * 100]
}
export function distance(a: RGB, b: RGB) {
  return 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2
}
export function withLocks(original: Swatch[], edited: Swatch[], size: number) {
  const fixed = edited.filter((c) => c.locked)
  const result = original
    .filter((c) => fixed.every((f) => distance(c.rgb, f.rgb) > 900))
    .slice(0, Math.max(0, size - fixed.length))
  for (const c of fixed) {
    const same = original.find((v) => hex(v.rgb) === hex(c.rgb))
    result.splice(Math.min(result.length, edited.indexOf(c)), 0, {
      ...c,
      coverage: c.sampled ? null : (same?.coverage ?? null),
    })
  }
  return result
}
