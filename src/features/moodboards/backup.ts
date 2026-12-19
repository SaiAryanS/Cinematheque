import { z } from 'zod'
import { download } from '../personal/download'
import { library } from '../colour/library'
import { layouts, sizes, presets } from './board'
import { formats, templates } from './creative'
import { store } from './storage'

const amount = z.number().min(0).max(100)
const colour = z.string().regex(/^#[0-9a-f]{6}$/i)
const rgb = z.tuple([z.int().min(0).max(255), z.int().min(0).max(255), z.int().min(0).max(255)])
const swatch = z.object({
  rgb,
  coverage: z.number().nullable(),
  locked: z.boolean(),
  sampled: z.boolean(),
})
const source = z.object({
  path: z.string().max(512),
  kind: z.enum(['poster', 'backdrop', 'upload']),
  mode: z.enum(['live', 'fixture']).optional(),
  film: z
    .object({ id: z.int().positive(), title: z.string(), year: z.number().nullable() })
    .optional(),
  upload: z.string().optional(),
})
const dates = { created: z.number(), updated: z.number() }
const palette = z.object({
  ...dates,
  key: z.string().startsWith('palette:'),
  name: z.string(),
  size: z.int().min(3).max(10),
  source,
  colours: z.array(swatch).min(1).max(10),
  analysis: z.object({
    colours: z.array(swatch).min(1).max(10),
    temperature: z.array(z.number()),
    lightness: z.array(z.number()),
    saturation: z.array(z.number()),
    accent: rgb.optional(),
  }),
})
const item = z
  .discriminatedUnion('kind', [
    z.object({
      kind: z.literal('Image'),
      source,
      x: amount,
      y: amount,
      fit: z.boolean().optional(),
      zoom: z.number().min(100).max(250),
      caption: z.boolean(),
      opacity: amount.optional(),
      title: z.boolean().optional(),
      year: z.boolean().optional(),
      custom: z.string().optional(),
      credits: z.record(z.string(), z.string()).optional(),
    }),
    z.object({
      kind: z.literal('Text'),
      content: z.string().max(1024),
      preset: z.enum(presetsKeys()),
      size: z.number().min(1).max(200),
      ink: colour,
      align: z.enum(['left', 'center', 'right']),
    }),
    z.object({ kind: z.literal('Divider'), ink: colour }),
    z.object({
      kind: z.literal('Palette'),
      values: z.array(colour).min(1).max(10),
      reference: z.string().optional(),
      original: z.array(colour).max(10).optional(),
      shape: z.enum(['Bands', 'Circles', 'Steps']).optional(),
    }),
  ])
  .and(z.object({ hidden: z.boolean().optional() }))
function presetsKeys() {
  return Object.keys(presets) as (keyof typeof presets)[]
}
const dimension = z.int().min(384).max(4096)
const scale = z.number().min(0).max(200)
const art = z.object({
  format: z.enum(formats),
  treatment: z.enum(templates),
  effects: z.object({
    Monochrome: amount,
    Sepia: amount,
    Temperature: z.number().min(-100).max(100),
    Contrast: scale,
    Saturation: scale,
    Brightness: scale,
    Vignette: amount,
    Grain: amount,
    Gradient: amount,
  }),
  from: colour,
  to: colour,
  ink: colour,
  border: z.number().min(0).max(24),
  vertical: z.boolean(),
  ranking: z.boolean(),
  minimal: z.boolean(),
  shade: z.boolean(),
  custom: z.tuple([dimension, dimension]).refine(([w, h]) => w * h <= 9000000),
  director: z.int().positive().optional(),
})
const board = z.object({
  ...dates,
  key: z.string().regex(/^board:[0-9-]+$/),
  title: z.string(),
  layout: z.enum(layouts),
  format: z.enum(Object.keys(sizes) as (keyof typeof sizes)[]),
  margin: z.number().min(0).max(140),
  gap: z.number().min(0).max(54),
  captions: z.boolean(),
  background: colour,
  items: z.array(item).max(12),
  art: art.optional(),
  thumbnail: z
    .string()
    .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/)
    .optional(),
})
const archive = z.object({
  version: z.literal('creative-1'),
  boards: z.array(board),
  palettes: z.array(palette),
  files: z.array(z.string().regex(/^data:image\/(jpeg|webp|png|avif);base64,[A-Za-z0-9+/=]+$/)),
})
export async function backupCreative() {
  const boards = await store(),
    palettes = await library()
  const files = new Map<Blob, string>()
  const json = JSON.parse(
    JSON.stringify({ boards, palettes }, (_, value) => {
      if (!(value instanceof Blob)) return value
      if (!files.has(value)) files.set(value, String(files.size))
      return files.get(value)
    }),
  )
  const data: string[] = []
  for (const file of files.keys()) {
    data.push(
      await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
      }),
    )
  }
  download(
    new Blob([JSON.stringify({ ...json, files: data, version: 'creative-1' })], {
      type: 'application/json',
    }),
    'cinematheque-creative.json',
  )
}
export async function restoreCreative(file: File) {
  const data = archive.parse(JSON.parse(await file.text()))
  const files = data.files.map((url) => {
    const bytes = atob(url.slice(url.indexOf(',') + 1))
    return new Blob([Uint8Array.from(bytes, (s) => s.charCodeAt(0))], {
      type: url.slice(5, url.indexOf(';')),
    })
  })
  function decode(s: z.infer<typeof source>) {
    const { upload, ...rest } = s
    if (rest.kind !== 'upload') {
      if (!rest.mode || upload !== undefined) throw Error('Invalid image reference')
      return rest
    }
    const blob = upload !== undefined && files[Number(upload)]
    if (!blob || rest.mode) throw Error('Missing upload')
    return { ...rest, upload: blob }
  }
  const palettes = data.palettes.map((p) => ({ ...p, source: decode(p.source) }))
  const boards = data.boards.map((b) => ({
    ...b,
    items: b.items.map((v) => {
      if (v.kind !== 'Image') return v
      if (v.source.kind === 'upload' && !/^asset:[0-9-]+$/.test(v.source.path))
        throw Error('Invalid asset')
      return { ...v, source: decode(v.source) }
    }),
  }))
  if (
    !confirm(
      'Merge missing creative projects, moodboards and palettes? Existing entries will be kept.',
    )
  )
    return false
  const keys = new Set([...(await store()), ...(await library())].map((v) => v.key))
  for (const p of palettes) if (!keys.has(p.key)) await library(p)
  for (const b of boards) if (!keys.has(b.key)) await store(b)
  return true
}
