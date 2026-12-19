export type Mode = 'fixture' | 'live'
export interface Status {
  mode: Mode
  configured: boolean
}
export interface ApiError {
  code: string
  message: string
}
export interface Genre {
  id: number
  name: string
}
export interface Language {
  code: string
  name: string
}
export interface Country {
  code: string
  name: string
}
export interface MovieImage {
  path: string
}
export interface Catalogue {
  genres: Genre[]
  languages: Language[]
  images: { base: string; posters: string[]; backdrops: string[] }
}
export interface FilmImages {
  backdrops: MovieImage[]
  posters: MovieImage[]
}
export interface Summary {
  id: number
  title: string
  original: string | null
  year: number | null
  language: string | null
  poster: MovieImage | null
}
export interface Results {
  page: number
  pages: number
  total: number
  films: Summary[]
}
export interface Credit {
  id?: number | null
  name: string
  role: string | null
}
export interface Video {
  site: 'YouTube' | 'Vimeo'
  key: string
  official: boolean
}
export interface Film extends Summary {
  keywords?: string[]
  releaseDate?: string | null
  alternateTitles?: string[]
  backdrop: MovieImage | null
  runtime: number | null
  genres: Genre[]
  countries: Country[]
  synopsis: string | null
  rating: number | null
  votes: number | null
  cast: Credit[]
  crew: Credit[]
  trailers: Video[]
  related: Summary[]
}

export interface Person {
  id: number
  name: string
  portrait: MovieImage | null
  department: string | null
}
export interface People {
  results: Person[]
  pages: number
}
export interface Profile extends Person {
  birthday: string | null
  deathday: string | null
  birthplace: string | null
  films: (Summary & { backdrop: MovieImage | null })[]
}
