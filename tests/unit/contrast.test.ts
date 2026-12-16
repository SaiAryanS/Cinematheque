import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8')

const colours = new Map(
  Array.from(css.matchAll(/--(\w+):\s*#([\da-f]{6})/gi), ([, key, value]) => [key, value]),
)
function luminance(key: string) {
  const hex = colours.get(key)
  if (!hex) throw new Error(`No colour for ${key}`)
  function linear(offset: number) {
    const c = parseInt(hex!.slice(offset, offset + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(0) + 0.7152 * linear(2) + 0.0722 * linear(4)
}
function contrast(a: string, b: string) {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
describe('palette contrast', () => {
  it.each([
    ['ivory', 'burgundy'],
    ['ivory', 'midnight'],
    ['ivory', 'ink'],
    ['gold', 'ink'],
  ])('supports small type in %s on %s', (a, b) => {
    expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5)
  })
  it.each(['rose', 'gold'])('reserves %s on burgundy for decoration', (accent) => {
    expect(contrast(accent, 'burgundy')).toBeLessThan(4.5)
  })
})
