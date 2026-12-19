import { useEffect, useRef, useState } from 'react'
import { draw, analyse } from '../colour/image'
import type { Source } from '../colour/library'
import { hex } from '../colour/palette'
import { key, type Board } from './board'

export async function local(file: File, signal: AbortSignal): Promise<Source> {
  if (
    !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) ||
    file.size > 20 * 1024 * 1024
  )
    throw Error('Choose a JPEG, PNG, WebP or AVIF up to 20 MB.')
  const source: Source = { kind: 'upload', upload: file, path: key('asset') }
  const canvas = document.createElement('canvas')
  await draw(source, canvas, signal)
  const probe = document.createElement('canvas')
  probe.width = probe.height = 128
  const ctx = probe.getContext('2d')!
  ctx.drawImage(canvas, 0, 0, 128, 128)
  if (!ctx.getImageData(0, 0, 128, 128).data.some((value, i) => i % 4 === 3 && value))
    throw Error('This image has no visible pixels.')
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.94),
  )
  if (!blob) throw Error('This image could not be prepared.')
  signal.throwIfAborted()
  return { ...source, upload: blob }
}
export function usePictures(board: Board) {
  const cache = useRef(new Map<string, HTMLCanvasElement>())
  const [attempt, retry] = useState(0)
  const [result, set] = useState<{
    key: string
    images: Map<string, HTMLCanvasElement>
    errors: string[]
  }>()
  const sources = board.items.flatMap((v) => (v.kind === 'Image' ? [v.source] : []))
  const latest = useRef(sources)
  useEffect(() => {
    latest.current = sources
  }, [sources])
  const paths = JSON.stringify([...new Set(sources.map((s) => s.path))].sort())
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const needed = new Map(latest.current.map((s) => [s.path, s]))
    const images = cache.current
    for (const path of images.keys()) if (!needed.has(path)) images.delete(path)
    const queue = [...needed.values()].filter((s) => !images.has(s.path))
    const errors: string[] = []
    async function worker() {
      while (queue.length && !signal.aborted) {
        const source = queue.shift()!
        const canvas = document.createElement('canvas')
        try {
          await draw(source, canvas, signal)
          if (!signal.aborted) images.set(source.path, canvas)
        } catch (error) {
          errors.push(
            (source.film?.title ?? 'Local image') +
              ' · ' +
              (error instanceof Error ? error.message : 'Could not load image'),
          )
        }
      }
    }
    void Promise.all([worker(), worker()]).then(() => {
      if (!signal.aborted) set({ key: paths, images: new Map(images), errors })
    })
    return () => controller.abort()
    // A source path is immutable. Typography, crop and order never invalidate it.
  }, [paths, attempt])
  return {
    pictures: result?.key === paths ? result : undefined,
    retry: () => {
      set(undefined)
      retry((n) => n + 1)
    },
  }
}
export function extract(
  sources: Source[],
  images: Map<string, HTMLCanvasElement>,
  signal: AbortSignal,
) {
  return new Promise<string[]>((resolve, reject) => {
    signal.throwIfAborted()
    const source = sources[0]!
    let canvas = images.get(source.path)!
    if (sources.length > 1) {
      canvas = document.createElement('canvas')
      canvas.width = 180
      canvas.height = 180
      const ctx = canvas.getContext('2d')!
      sources.forEach((s, i) =>
        ctx.drawImage(
          images.get(s.path)!,
          0,
          (i * 180) / sources.length,
          180,
          180 / sources.length,
        ),
      )
    }
    const identity: Source =
      sources.length === 1
        ? source
        : { kind: 'upload', path: JSON.stringify(sources.map((s) => s.path)) }
    const cancel = () => {
      stop?.()
      reject(Error('Selection changed.'))
    }
    let stop: (() => void) | undefined
    signal.addEventListener('abort', cancel, { once: true })
    stop = analyse(canvas, identity, 6, (data) => {
      signal.removeEventListener('abort', cancel)
      if (data) resolve(data.colours.map((c) => hex(c.rgb)))
      else reject(Error('No readable colours in this selection.'))
    })
  })
}
