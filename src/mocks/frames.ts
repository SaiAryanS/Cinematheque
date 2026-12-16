import spectator from '../assets/spectator.avif'
import projectionist from '../assets/projectionist.avif'
import auditorium from '../assets/auditorium.avif'
import type { Frame } from '../types/frame'

export const frames = [
  {
    src: spectator,
    title: 'The Spectator',
    alt: 'A woman looks up at the screen, her profile lit by a shaft of projector light.',
  },
  {
    src: projectionist,
    title: 'The Projectionist',
    alt: 'A projectionist stands in shadow beside the reels of a film projector.',
  },
  {
    src: auditorium,
    title: 'The Auditorium',
    alt: 'A lone viewer faces a glowing screen in a grand Art Deco cinema.',
  },
] satisfies [Frame, ...Frame[]]
