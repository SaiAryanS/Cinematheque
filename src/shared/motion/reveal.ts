import { gsap } from 'gsap'
import { timing } from './timing'
import { useEffects } from './useReducedMotion'

export function revealText(timeline: gsap.core.Timeline, elements: NodeListOf<Element>) {
  const full = useEffects.getState().effective === 'full'
  return timeline.from(
    elements,
    {
      opacity: full ? 0.4 : 0.65,
      y: full ? 15 : 6,
      stagger: timing.stagger,
      duration: timing.text,
    },
    0,
  )
}
export function revealImage(timeline: gsap.core.Timeline, image: Element) {
  if (image.hasAttribute('data-strip')) {
    return timeline.from(
      image.querySelectorAll('figure'),
      { xPercent: -3, opacity: 0.55, stagger: timing.stagger, duration: timing.text },
      0,
    )
  }
  return timeline.from(image, { opacity: 0.6, clipPath: 'inset(5% 2%)', duration: timing.image }, 0)
}

export function entranceSequence(root: HTMLElement) {
  const mode = useEffects.getState().effective
  if (mode === 'minimal' || document.hidden || !window.IntersectionObserver) return
  const timeline = gsap.timeline({
    paused: true,
    defaults: { ease: 'power3.out', immediateRender: false },
  })
  timeline.timeScale(mode === 'full' ? 1 : 1.6)
  const texts = root.querySelectorAll('[data-reveal-text]')
  if (texts.length) revealText(timeline, texts)
  const lines = root.querySelectorAll('h1 [data-reveal-text], [data-reveal-text] h1')
  if (lines.length)
    timeline.fromTo(
      lines,
      { clipPath: 'inset(-10% -4% 7%)' },
      { clipPath: 'inset(-10% -4% -15%)', duration: timing.text, stagger: timing.stagger },
      0,
    )
  const emphasis = root.querySelector('h1 em')
  if (emphasis)
    timeline.from(
      emphasis,
      { letterSpacing: '-0.015em', opacity: 0.7, duration: timing.text },
      timing.stagger,
    )
  const image = root.querySelector('[data-reveal-image]')
  if (image) revealImage(timeline, image)
  let visible = false
  function play() {
    timeline.paused(!visible || document.hidden)
  }
  const observer = new IntersectionObserver((entries) => {
    visible = !!entries[entries.length - 1]?.isIntersecting
    play()
  })
  observer.observe(root)
  document.addEventListener('visibilitychange', play)
  const unsubscribe = useEffects.subscribe(({ effective }) => {
    if (effective !== mode) stop()
  })
  let stopped = false
  function stop() {
    if (stopped) return
    stopped = true
    unsubscribe()
    observer.disconnect()
    document.removeEventListener('visibilitychange', play)
    timeline.revert()
  }
  timeline.eventCallback('onComplete', stop)
  return stop
}
