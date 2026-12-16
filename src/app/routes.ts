export const archivePath = '/films/:id?'
export const rooms = [
  { path: '/directors', title: 'Directors' },
  { path: '/timeline', title: 'Timeline' },
  { path: '/atlas', title: 'Atlas' },
  { path: '/colour', title: 'Colour of Cinema' },
  { path: '/archive', title: 'Personal archive' },
  { path: '/discover', title: 'Discover' },
  { path: '/studio', title: 'Poster studio' },
] as const

export const plannedRoutes = [...rooms, { path: '/directors/:id', title: 'Director' }]
