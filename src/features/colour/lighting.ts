import { field } from './fields'
import { observeFrame } from '../../shared/motion/atmosphere'
import { analyse } from './image'

function pointerDepth(frame: HTMLElement) {
  if (!frame.matches('.gate,.print')) return
  const mouse = matchMedia('(hover:hover) and (pointer:fine)')
  let pending = 0
  let x = 0,
    y = 0
  function move(e: PointerEvent) {
    const root = document.documentElement
    if (
      !mouse.matches ||
      e.pointerType !== 'mouse' ||
      root.dataset.effects !== 'full' ||
      root.hasAttribute('data-constrained')
    )
      return
    x = e.clientX
    y = e.clientY
    if (pending) return
    pending = requestAnimationFrame(() => {
      pending = 0
      const box = frame.getBoundingClientRect()
      if (!box.width || !box.height) return
      const offset = (value: number) => Math.max(-1, Math.min(1, 1 - 2 * value)).toFixed(2)
      frame.style.setProperty('--px', offset((x - box.left) / box.width))
      frame.style.setProperty('--py', offset((y - box.top) / box.height))
    })
  }
  function clear() {
    cancelAnimationFrame(pending)
    pending = 0
    frame.style.removeProperty('--px')
    frame.style.removeProperty('--py')
  }
  frame.addEventListener('pointermove', move)
  frame.addEventListener('pointerleave', clear)
  return () => {
    clear()
    frame.removeEventListener('pointermove', move)
    frame.removeEventListener('pointerleave', clear)
  }
}

// Use only the decoded local still. Never change a catalogue image's CORS mode or refetch it.
export function litFrame(frame: HTMLElement) {
  let sampled = ''
  return observeFrame(frame, () => {
    const release = pointerDepth(frame)
    let cancel: (() => void) | undefined
    let source = ''
    function sample() {
      const img = frame.querySelector('img')
      if (!img?.naturalWidth || !img.currentSrc || source === img.currentSrc) return
      cancel?.()
      source = img.currentSrc
      if (source === sampled) return
      sampled = ''
      frame.style.removeProperty('--highlights')
      frame.style.removeProperty('--ambient')
      try {
        const thumbnail = frame.dataset.thumbnail
        if (
          new URL(source).origin !== location.origin &&
          !(thumbnail && source.startsWith('data:image/jpeg;'))
        )
          return
        const canvas = document.createElement('canvas')
        canvas.width = 112
        canvas.height = Math.min(
          112,
          Math.max(1, Math.round((112 * img.naturalHeight) / img.naturalWidth)),
        )
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const p = pixels.data
        for (let i = 0; i < p.length; i += 4) {
          const l = 0.2126 * p[i]! + 0.7152 * p[i + 1]! + 0.0722 * p[i + 2]!
          p[i] = 255
          p[i + 1] = 148
          p[i + 2] = 83
          p[i + 3] = Math.max(0, l - 180) * 3.4
        }
        cancel = analyse(canvas, { kind: 'backdrop', path: thumbnail ?? source }, 3, (result) => {
          const colour = result?.colours[0]?.rgb
          const surface = frame.closest<HTMLElement>('[data-field]')
          if (surface)
            for (const [prop, value] of Object.entries(field(result)))
              surface.style.setProperty(prop, String(value))
          sampled = source
          if (colour) frame.style.setProperty('--ambient', colour.join(' '))
        })
        ctx.putImageData(pixels, 0, 0)
        frame.style.setProperty('--highlights', 'url(' + canvas.toDataURL() + ')')
      } catch {
        /* Original still and static grain remain available. */
      }
    }
    frame.addEventListener('load', sample, true)
    sample()
    return () => {
      cancel?.()
      release?.()
      frame.removeEventListener('load', sample, true)
    }
  })
}
