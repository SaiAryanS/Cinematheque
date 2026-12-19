import { create, image, key, text, type Board, type Item } from './board'
import { films } from '../atlas/content'
import registry from '../directors/registry.json'
export const templates = [
  'Minimalist editorial',
  'Full-bleed cinematic',
  'Vintage theatrical',
  'Analogue film',
  'Monochrome',
  'Colour study',
  'Museum exhibition',
  'Typography-first',
] as const
export const formats = [
  'Cinematic Wallpaper',
  'Alternative Movie Poster',
  'Film Strip',
  'Film Tribute',
  'Director Tribute',
  'Colour Composition',
  'Double Feature Poster',
  'Personal Top Four',
] as const
export type Format = (typeof formats)[number]
export type Treatment = (typeof templates)[number]
export const defaults = {
  Monochrome: 0,
  Sepia: 0,
  Temperature: 0,
  Contrast: 100,
  Saturation: 100,
  Brightness: 100,
  Vignette: 0,
  Grain: 0,
  Gradient: 0,
}
export type Art = {
  format: Format
  treatment: Treatment
  effects: typeof defaults
  from: string
  to: string
  ink: string
  border: number
  vertical: boolean
  ranking: boolean
  minimal: boolean
  shade: boolean
  custom: [number, number]
  director?: number
}
export const examples = [
  [157336],
  [843],
  [19, 62, 603],
  [120467],
  [5801],
  [894803],
  [11104, 11220],
  [158023, 253533, 45316, 459713],
] as const
export function example(index: number) {
  return examples[index]!.map((id) => {
    const { title, year, poster, backdrop } = films[id]
    const portrait = index === 7 || index === 1
    return image({
      mode: 'live',
      film: { title, year, id },
      kind: portrait ? 'poster' : 'backdrop',
      path: (portrait ? poster : backdrop) ?? backdrop ?? poster!,
    })
  })
}
export const styles: Treatment[] = [
  'Full-bleed cinematic',
  'Vintage theatrical',
  'Analogue film',
  'Minimalist editorial',
  'Museum exhibition',
  'Colour study',
  'Typography-first',
  'Monochrome',
]
export function treatment(t: Treatment): Pick<Board, 'layout' | 'gap' | 'margin' | 'background'> & {
  effects: typeof defaults
  border: number
} {
  const [layout, gap, margin, background, border, effects] = (
    [
      ['The Editorial Spread', 28, 88, '#260609', 0, {}],
      ['The Blank Canvas', 0, 0, '#171311', 0, { Gradient: 38 }],
      ['The Colour Study', 16, 48, '#790B13', 10, { Sepia: 32, Grain: 15, Vignette: 32 }],
      ['The Triptych', 24, 36, '#171311', 0, { Grain: 24, Contrast: 110 }],
      ['The Contact Sheet', 10, 30, '#171311', 0, { Monochrome: 100, Contrast: 118 }],
      ['The Colour Study', 14, 36, '#260609', 0, {}],
      ['The Editorial Spread', 34, 76, '#260609', 3, {}],
      ['The Diptych', 18, 45, '#790B13', 0, {}],
    ] as const
  )[templates.indexOf(t)]!
  return { layout, gap, margin, background, border, effects: { ...defaults, ...effects } }
}
export function project(
  format: Format,
  items: Item[] = [],
  title: string = format,
  style = styles[formats.indexOf(format)]!,
): Board {
  const { effects, border, ...layout } = treatment(style)
  return {
    ...create(),
    ...layout,
    title,
    items,
    format:
      format === 'Cinematic Wallpaper' || format === 'Film Strip'
        ? 'Landscape'
        : format === 'Alternative Movie Poster' || format === 'Double Feature Poster'
          ? 'Poster'
          : format === 'Personal Top Four'
            ? 'Square'
            : 'Portrait',
    art: {
      format,
      treatment: style,
      effects,
      border,
      from: '#171311',
      to: '#790B13',
      ink: '#FFF0DC',
      vertical: false,
      ranking: format === 'Personal Top Four',
      minimal: false,
      shade: false,
      custom: [1080, 1350],
    },
  }
}
export function starter(i: number) {
  const format = formats[i]!
  const items = example(i)
  const first = items[0]!
  const title = first.kind === 'Image' ? first.source.film!.title : ''
  if (i === 1 || i === 3) items.push(text('Title', title))
  if (i === 3) items.push(text('Personal note', 'What stays with me'))
  if (i === 4) items.unshift(text('Title', 'Satyajit Ray'))
  if (i === 5) items.push(text('Subtitle', title))
  if (i === 6) items.push(text('Title', 'Two nights in Hong Kong'))
  const b = project(format, items)
  if (i === 4) b.art!.director = registry.find((d) => d.name === 'Satyajit Ray')?.id
  return b
}
export function convert(b: Board, format: Format) {
  const copy = project(format, b.items, b.title + ' · ' + format)
  return {
    ...copy,
    key: key(),
    captions: b.captions,
    background: b.background,
    art: { ...copy.art!, ink: b.art?.ink ?? copy.art!.ink, director: b.art?.director },
  }
}
export const dimensions = (b: Board) => (b.format === 'Custom' && b.art ? b.art.custom : null)
export function visible(b: Board) {
  const items = b.items.filter((v) => !v.hidden && !(b.art?.minimal && v.kind === 'Text'))
  if (
    b.art?.treatment === 'Full-bleed cinematic' ||
    (b.art?.format === 'Cinematic Wallpaper' && !b.margin)
  ) {
    items.sort((a, b) => Number(b.kind === 'Image') - Number(a.kind === 'Image'))
  }
  return items
}
