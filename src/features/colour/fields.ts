import type { CSSProperties } from 'react'
import type { Analysis } from './palette'
export function field(data?: Analysis | null) {
  const [first, second, third] = data?.colours ?? []
  if (!first) return {}
  return {
    '--wash-a': first.rgb.join(' '),
    '--wash-b': (second ?? first).rgb.join(' '),
    '--wash-c': (third ?? second ?? first).rgb.join(' '),
    '--origin': 20 + (first.rgb[0] % 40) + '%',
  } as CSSProperties
}
