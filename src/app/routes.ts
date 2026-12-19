export const atlasPath = '/atlas/:region?'
export const archivePath = '/films/:id?'
export const studioPath = '/studio'
export const directorPath = '/directors/:id?'

export const theatrePath = '/theatre'
export const rooms = [
  { path: theatrePath, title: 'Aspect Ratio Theatre' },
  { path: studioPath, title: 'Creative Studio' },
] as const
export const plannedRoutes: readonly { path: string; title: string }[] = []
