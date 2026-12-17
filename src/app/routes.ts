export const atlasPath = '/atlas/:region?'
export const archivePath = '/films/:id?'
export const rooms = [
  { path: '/colour', title: 'Colour of Cinema' },
  { path: '/archive', title: 'Personal archive' },
  { path: '/discover', title: 'Discover' },
  { path: '/studio', title: 'Poster studio' },
] as const

export const directorPath = '/directors/:id?'
export const plannedRoutes = rooms
