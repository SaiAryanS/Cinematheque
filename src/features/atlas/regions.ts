// A city locates a film culture. Offset the numbered keys in dense clusters.
interface Region {
  slug: string
  name: string
  title: string
  city: string
  point: [number, number]
  key: [number, number]
}
export const regions = [
  {
    slug: 'india',
    name: 'India',
    title: 'A Cinema of Many Voices',
    city: 'Kolkata',
    point: [88.36, 22.57],
    key: [770, 234],
  },
  {
    slug: 'japan',
    name: 'Japan',
    title: 'Between Silence and Spectacle',
    city: 'Tokyo',
    point: [139.69, 35.68],
    key: [1000, 158],
  },
  {
    slug: 'south-korea',
    name: 'South Korea',
    title: 'Beneath the Surface',
    city: 'Seoul',
    point: [126.98, 37.57],
    key: [938, 93],
  },
  {
    slug: 'hong-kong',
    name: 'Hong Kong',
    title: 'The City That Never Stops Dreaming',
    city: 'Hong Kong',
    point: [114.17, 22.32],
    key: [920, 237],
  },
  {
    slug: 'mainland-china-and-taiwan',
    name: 'Mainland China & Taiwan',
    title: 'Landscapes of Memory',
    city: 'Taipei',
    point: [121.56, 25.04],
    key: [850, 130],
  },
  {
    slug: 'france',
    name: 'France',
    title: 'The Freedom to Reinvent',
    city: 'Paris',
    point: [2.35, 48.86],
    key: [487, 135],
  },
  {
    slug: 'italy',
    name: 'Italy',
    title: 'Beauty in the Imperfect',
    city: 'Rome',
    point: [12.5, 41.9],
    key: [571, 189],
  },
  {
    slug: 'united-kingdom',
    name: 'United Kingdom',
    title: 'Between Tradition and Rebellion',
    city: 'London',
    point: [-0.13, 51.51],
    key: [500, 62],
  },
  {
    slug: 'united-states',
    name: 'United States',
    title: 'The Art of Reinvention',
    city: 'New York',
    point: [-74, 40.71],
    key: [259, 98],
  },
  {
    slug: 'germany',
    name: 'Germany',
    title: 'Shadows, History and Identity',
    city: 'Berlin',
    point: [13.4, 52.52],
    key: [610, 65],
  },
  {
    slug: 'iran',
    name: 'Iran',
    title: 'The Extraordinary Ordinary',
    city: 'Tehran',
    point: [51.39, 35.69],
    key: [710, 119],
  },
  {
    slug: 'latin-america',
    name: 'Latin America',
    title: 'Memory, Resistance and Imagination',
    city: 'Mexico City',
    point: [-99.13, 19.43],
    key: [224, 250],
  },
] as const satisfies readonly Region[]
export type Place = (typeof regions)[number]
export type Slug = Place['slug']
export const regionPath = (slug: Slug) => '/atlas/' + slug
export const numberOf = (place: Place) => String(regions.indexOf(place) + 1).padStart(2, '0')
