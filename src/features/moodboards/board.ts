import { films } from '../atlas/content'
import type { Source } from '../colour/library'
import type { Art } from './creative'
export const layouts = [
  'The Contact Sheet',
  'The Editorial Spread',
  'The Diptych',
  'The Triptych',
  'The Colour Study',
  'The Scrapbook',
  'The Blank Canvas',
] as const
export const sizes = {
  Square: [1080, 1080],
  Portrait: [1080, 1350],
  Story: [1080, 1920],
  Landscape: [1920, 1080],
  QHD: [2560, 1440],
  'MacBook Air 13-inch': [2560, 1664],
  '4K': [3840, 2160],
  Ultrawide: [3440, 1440],
  Mobile: [1080, 2400],
  Poster: [2000, 3000],
  'Large poster': [2400, 3600],
  Custom: [1080, 1350],
} as const
export const presets = {
  Title: 102,
  Subtitle: 64,
  Caption: 26,
  Quotation: 58,
  'Personal note': 38,
  Text: 32,
}
export type Preset = keyof typeof presets
export type Item = { hidden?: boolean } & (
  | {
      kind: 'Image'
      source: Source
      x: number
      y: number
      fit?: boolean
      zoom: number
      caption: boolean
      opacity?: number
      credits?: Record<string, string>
      custom?: string
      title?: boolean
      year?: boolean
    }
  | {
      kind: 'Text'
      content: string
      preset: Preset
      size: number
      align: 'left' | 'center' | 'right'
      ink: string
    }
  | { kind: 'Divider'; ink: string }
  | {
      kind: 'Palette'
      values: string[]
      reference?: string
      original?: string[]
      shape?: 'Bands' | 'Circles' | 'Steps'
    }
)
export type Board = {
  art?: Art
  thumbnail?: string
  key: string
  title: string
  created: number
  updated: number
  layout: (typeof layouts)[number]
  format: keyof typeof sizes
  margin: number
  gap: number
  background: string
  captions: boolean
  items: Item[]
}
export const key = (prefix = 'board') =>
  prefix + ':' + Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
export const image = (source: Source): Item => ({
  kind: 'Image',
  source,
  x: 50,
  y: 50,
  zoom: 100,
  caption: true,
})
export const text = (preset: Preset, content: string, ink = '#FFF0DC'): Item => ({
  kind: 'Text',
  preset,
  content,
  ink,
  size: presets[preset],
  align: 'center',
})
export const label = (v: Item) =>
  v.kind === 'Image'
    ? (v.source.film?.title ?? 'Local image')
    : v.kind === 'Text'
      ? v.content.slice(0, 32) || v.preset
      : v.kind === 'Palette' && v.values.length === 1
        ? 'Swatch'
        : v.kind
export const starters = [
  ['The Colours of Longing', 'The Colour Study', [843, 11104], 'A glance held a moment longer.'],
  ['The Geometry of Cinema', 'The Editorial Spread', [120467, 19, 10404], 'Lines of sight'],
  ['Worlds Beyond Our Own', 'The Triptych', [62, 157336, 129], 'Across the threshold'],
  [
    'Memories of Summer',
    'The Scrapbook',
    [1391, 11216, 5801],
    'What I remember first is the light.',
  ],
  ['The Poetry of Ordinary Life', 'The Diptych', [18148, 25538], 'Rooms after everyone has left'],
  [
    'The Indian Cinematic Imagination',
    'The Contact Sheet',
    [158023, 253533, 894803, 29971, 45316, 459713],
    'Six ways of looking',
  ],
] as const
export function create(starter?: (typeof starters)[number]): Board {
  const now = Date.now()
  const board: Board = {
    key: key(),
    title: starter?.[0] ?? 'Untitled moodboard',
    layout: starter?.[1] ?? 'The Blank Canvas',
    format: 'Portrait',
    gap: 18,
    margin: 54,
    background: '#260609',
    captions: true,
    items: [],
    created: now,
    updated: now,
  }
  if (starter) {
    for (const id of starter[2]) {
      const { title, year, backdrop, poster } = films[id]
      board.items.push(
        image({
          film: { id, title, year },
          path: backdrop ?? poster!,
          kind: backdrop ? 'backdrop' : 'poster',
          mode: 'live',
        }),
      )
    }
    if (board.layout === 'The Scrapbook') {
      board.background = '#FFF0DC'
      board.items.splice(1, 0, text('Personal note', starter[3], '#790B13'))
    }
    if (board.layout === 'The Editorial Spread') board.items.push(text('Subtitle', starter[3]))
    if (board.layout === 'The Colour Study') board.items.push(text('Quotation', starter[3]))
    if (board.layout === 'The Triptych') board.format = 'Landscape'
  }
  return board
}
