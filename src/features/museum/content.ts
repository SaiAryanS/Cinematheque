import plaza from '../../assets/plaza.avif'
import platform from '../../assets/platform.avif'
import studio from '../../assets/studio.avif'
import type { Frame } from '../../types/frame'
import type { Slug } from './exhibitions/programme'
import films from './exhibitions/films.json'

export interface Exhibition extends Frame {
  id: string
  slug: Slug
  next: Slug
  number: string
  introduction: string
  essay: string
  exercise: string
}

export const exhibitions: Exhibition[] = [
  {
    id: 'human',
    next: 'love-loss',
    number: '01',
    slug: 'the-human-condition',
    title: 'The Human Condition',
    src: plaza,
    alt: 'A lone man in a dark coat crosses a wet plaza beneath office towers.',
    introduction:
      'A city built for thousands. A single figure on the way home. How much of a life can we read in a walk?',
    essay:
      'The offices are still lit. Somewhere behind the glass, someone has stayed late. From this height we can see the man’s reflection more clearly than his face. He could be leaving a job he spent years chasing, or hurrying to meet someone who has waited too long.',
    exercise:
      'Cover the buildings with your hand. Watch the distance between the man and his reflection. When you bring the towers back, does his solitude feel chosen?',
  },
  {
    id: 'love',
    next: 'beyond-the-frame',
    number: '02',
    slug: 'love-loss',
    title: 'Love, Loss & Everything in Between',
    src: platform,
    alt: 'Two faces meet across a rain-streaked train window.',
    introduction:
      'On either side of a pane of glass, two people share the last few seconds before a train pulls away.',
    essay:
      'Rain gives the window a surface. For an instant we can look at the drops instead of the faces, the way we might look away from someone we are about to miss. Years later, the pattern of water on another window might be enough to bring this platform back.',
    exercise:
      'Imagine the sound of the train starting under this still. Now replace it with the brakes of an arriving train. Which expression changes first?',
  },
  {
    id: 'frame',
    next: 'the-human-condition',
    number: '03',
    slug: 'beyond-the-frame',
    title: 'Beyond the Frame',
    src: studio,
    alt: 'A movie camera stands in silhouette beneath diagonal beams of studio light.',
    introduction:
      'Before the actors arrive, light has already divided the room. Follow the lines that tell the eye where to linger.',
    essay:
      'The camera points across the studio. The light falls across its path at an angle, drawing a second set of lines on the floor. Where the two directions meet, there is just enough empty space for us to imagine someone stepping into the shot.',
    exercise:
      'Hide the windows along the top edge. The beams still cross the room, but their source is suddenly outside the frame. What would you expect to enter from the left?',
  },
]

export const collections = [
  ['The Film Archive', 'Explore films by title, language and place.'],
  ['The Director’s Room', 'Trace recurring ideas across a filmmaker’s work.'],
  ['Cinema Through Time', 'Follow the changing ways we make and watch films.'],
  ['The Cinematic Atlas', 'Travel between landscapes, cities and film cultures.'],
  ['Colour of Cinema', 'Study the palettes that give scenes their atmosphere.'],
  ['Your Personal Archive', 'Keep a record of screenings and reflections.'],
  ['Intelligent Discovery', 'Find a film for a particular mood.'],
  ['The Creative Studio', 'Compose a poster from your collection.'],
]

export function exhibitionForFilm(id: number) {
  return exhibitions.find((item) => Object.values(films[item.slug]).some((f) => f.id === id))
}

export function filmCount(slug: Slug) {
  return Object.keys(films[slug]).length
}
