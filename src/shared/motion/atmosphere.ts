import { useEffects } from './useReducedMotion'

type Light = (frame: HTMLElement) => void | (() => void)
const frames = new Map<Element, (visible: boolean) => void>()
let observer: IntersectionObserver | undefined

// A single observer for the museum. Reveals run once, grain follows visibility.
export function observeFrame(frame: HTMLElement, light?: Light) {
  if (!window.IntersectionObserver) return
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) frames.get(entry.target)?.(entry.isIntersecting)
  })
  let visible = false
  let release: ReturnType<Light>
  const update = () => {
    const mode = useEffects.getState().effective
    const active = visible && !document.hidden && mode !== 'minimal'
    frame.toggleAttribute('data-playing', active)
    if (mode === 'minimal' && frame.dataset.revealed) frame.dataset.revealed = 'static'
    if (visible && !frame.dataset.revealed) frame.dataset.revealed = active ? 'once' : 'static'
    if (active && light && !release) release = light(frame)
    if (!active && release) {
      release()
      release = undefined
    }
  }
  frames.set(frame, (value) => {
    visible = value
    update()
  })
  observer.observe(frame)
  document.addEventListener('visibilitychange', update)
  const unsubscribe = useEffects.subscribe(update)
  return () => {
    release?.()
    frame.removeAttribute('data-playing')
    unsubscribe()
    document.removeEventListener('visibilitychange', update)
    observer?.unobserve(frame)
    frames.delete(frame)
    if (!frames.size) {
      observer?.disconnect()
      observer = undefined
    }
  }
}

export function project(from: string, to: string) {
  return (
    (from === '/' && to === '/lobby') ||
    (from === '/lobby' &&
      ['/exhibitions', '/timeline', '/atlas', '/directors', '/discover', '/studio'].includes(to)) ||
    (['/lobby', '/exhibitions'].includes(from) && /^\/exhibitions\/[^/]+$/.test(to))
  )
}

export function stepStrip(event: React.KeyboardEvent<HTMLDivElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
  if (!delta) return
  const strip = event.currentTarget
  const frames = Array.from(strip.querySelectorAll('figure'))
  const next = frames[frames.indexOf(event.target as HTMLElement) + delta]
  if (!next) return
  event.preventDefault()
  next.focus({ preventScroll: true })
  const offset = next.getBoundingClientRect().left - strip.getBoundingClientRect().left
  strip.scrollBy({ left: offset + (next.offsetWidth - strip.clientWidth) / 2 })
}
