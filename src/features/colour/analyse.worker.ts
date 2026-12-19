import { distance, hsl, type Analysis, type RGB, type Swatch } from './palette'

function extract(pixels: Uint8ClampedArray, size: number): Analysis | null {
  const bins = new Map<number, { rgb: RGB; n: number }>()
  const saturation = [0, 0, 0],
    lightness = [0, 0, 0],
    temperature = [0, 0, 0]
  let total = 0
  for (let i = 0; i < pixels.length; i += 4) {
    const n = pixels[i + 3]! / 255
    if (!n) continue
    const r = pixels[i]!,
      g = pixels[i + 1]!,
      b = pixels[i + 2]!
    const key = (r >> 3) * 1024 + (g >> 3) * 32 + (b >> 3)
    const bin = bins.get(key) ?? { rgb: [0, 0, 0] as RGB, n: 0 }
    bin.n += n
    bin.rgb[0] += r * n
    bin.rgb[1] += g * n
    bin.rgb[2] += b * n
    bins.set(key, bin)
    const [h, s, l] = hsl([r, g, b])
    const t = Math.max(r, g, b) - Math.min(r, g, b) < 16 ? 1 : h < 80 || h >= 300 ? 0 : 2
    temperature[t]! += n
    saturation[s < 33 ? 0 : s < 67 ? 1 : 2]! += n
    lightness[l < 33 ? 0 : l < 67 ? 1 : 2]! += n
    total += n
  }
  if (!total) return null
  const points = [...bins.values()].sort((a, b) => b.n - a.n)
  for (const p of points) p.rgb = p.rgb.map((c) => c / p.n) as RGB
  // Frequency-weighted farthest points preserve small areas of contrasting colour.
  const centres = [points[0]!.rgb]
  while (centres.length < size) {
    let best = 0,
      next: RGB | undefined
    for (const { rgb, n } of points) {
      const gap = Math.min(...centres.map((c) => distance(rgb, c)))
      const score = gap * Math.sqrt(n)
      if (gap > 900 && score > best) {
        best = score
        next = rgb
      }
    }
    if (!next) break
    centres.push(next)
  }
  function assign() {
    const groups = centres.map(() => ({ rgb: [0, 0, 0] as RGB, n: 0 }))
    for (const { rgb, n } of points) {
      let nearest = 0,
        min = Infinity
      for (let i = 0; i < centres.length; i++) {
        const gap = distance(rgb, centres[i]!)
        if (gap < min) {
          nearest = i
          min = gap
        }
      }
      const group = groups[nearest]!
      group.n += n
      for (let j = 0; j < 3; j++) group.rgb[j]! += rgb[j]! * n
    }
    return groups
  }
  for (let round = 0; round < 10; round++) {
    const groups = assign()
    centres.length = 0
    for (const group of groups.sort((a, b) => b.n - a.n)) {
      if (!group.n) continue
      const mean = group.rgb.map((c) => Math.round(c / group.n)) as RGB
      if (centres.every((c) => distance(mean, c) > 900)) centres.push(mean)
    }
  }
  const colours: Swatch[] = assign().map(({ n }, i) => ({
    rgb: centres[i]!,
    coverage: (100 * n) / total,
    locked: false,
    sampled: false,
  }))
  colours.sort((a, b) => b.coverage! - a.coverage!)
  const dominant = colours[0]!.rgb
  const contrast = (s: Swatch) => distance(dominant, s.rgb) * Math.sqrt(s.coverage!)
  const accent = colours.slice(1).sort((a, b) => contrast(b) - contrast(a))[0]?.rgb
  const percent = (values: number[]) => values.map((n) => (n * 100) / total)
  return {
    colours,
    accent,
    temperature: percent(temperature),
    saturation: percent(saturation),
    lightness: percent(lightness),
  }
}
self.onmessage = ({ data }: { data: { pixels: Uint8ClampedArray; size: number } }) => {
  self.postMessage(extract(data.pixels, data.size))
}
