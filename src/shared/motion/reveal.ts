import { gsap } from 'gsap'
import { timing } from './timing'

export function revealText(timeline: gsap.core.Timeline, elements: NodeListOf<Element>) {
  return timeline.from(
    elements,
    { opacity: 0, y: 15, stagger: timing.stagger, duration: timing.text, ease: 'power3.out' },
    0,
  )
}
export function revealImage(timeline: gsap.core.Timeline, image: Element) {
  return timeline.from(
    image,
    { opacity: 0, clipPath: 'inset(0 0 12% 0)', duration: timing.image, ease: 'power3.out' },
    0,
  )
}

export function entranceSequence(root: HTMLElement) {
  const media = gsap.matchMedia()
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const timeline = gsap.timeline()
    revealText(timeline, root.querySelectorAll('[data-reveal-text]'))
    const image = root.querySelector('[data-reveal-image]')
    if (image) revealImage(timeline, image)
  })
  return () => media.revert()
}
