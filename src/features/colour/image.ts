import { photograph } from '../personal/print'
import { studies } from '../films/Parts'
import type { Source } from './library'
import type { Analysis } from './palette'

export async function draw(source: Source, canvas: HTMLCanvasElement, signal: AbortSignal) {
  let img: HTMLImageElement
  if (source.mode === 'live') {
    const sizes = source.kind === 'poster' ? ['w780', 'w500'] : ['w1280', 'w780']
    try {
      img = await photograph(source.path, sizes[0]!, signal)
    } catch {
      signal.throwIfAborted()
      img = await photograph(source.path, sizes[1]!, signal)
    }
  } else {
    const url = source.upload
      ? URL.createObjectURL(source.upload)
      : Object.hasOwn(studies, source.path)
        ? studies[source.path]
        : undefined
    if (!url) throw Error('No local image available.')
    img = new Image()
    try {
      img.src = url
      await img.decode()
    } finally {
      if (source.upload) URL.revokeObjectURL(url)
    }
  }
  signal.throwIfAborted()
  const ratio = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight))
  canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
  canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error()
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
}
const cache = new Map<string, Analysis>()
let nextUpload = 0
const uploads = new WeakMap<Blob, string>()
export function analyse(
  canvas: HTMLCanvasElement,
  source: Source,
  size: number,
  done: (result: Analysis | null) => void,
) {
  if (source.upload && !uploads.has(source.upload)) uploads.set(source.upload, String(++nextUpload))
  const key = JSON.stringify([
    source.mode,
    source.path,
    source.upload && uploads.get(source.upload),
    canvas.width,
    canvas.height,
    size,
  ])
  const hit = cache.get(key)
  if (hit) {
    done(hit)
    return
  }
  const small = document.createElement('canvas')
  const scale = Math.min(1, 180 / Math.max(canvas.width, canvas.height))
  small.width = Math.max(1, Math.round(canvas.width * scale))
  small.height = Math.max(1, Math.round(canvas.height * scale))
  const ctx = small.getContext('2d')
  if (!ctx) throw Error()
  ctx.drawImage(canvas, 0, 0, small.width, small.height)
  const pixels = ctx.getImageData(0, 0, small.width, small.height).data
  const worker = new Worker(new URL('./analyse.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: { data: Analysis | null }) => {
    if (data) {
      if (cache.size >= 48) cache.delete(cache.keys().next().value!)
      cache.set(key, data)
    }
    done(data)
    worker.terminate()
  }
  worker.onerror = () => {
    worker.terminate()
    done(null)
  }
  worker.postMessage({ pixels, size }, [pixels.buffer])
  return () => worker.terminate()
}
