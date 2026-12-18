// TMDB does not declare a width for original. Keep it out of width-based srcsets.
export const originalBackdropMedia =
  '(min-width: 1423px), (min-width: 1138px) and (min-resolution: 1.25dppx), (min-width: 949px) and (min-resolution: 1.5dppx), (min-width: 712px) and (min-resolution: 2dppx)'
const origin = 'https://image.tmdb.org/t/p/'
export function imageBase(path: string, base = origin) {
  return base === origin && /^\/[\w-]+\.(jpg|png|webp)$/.test(path) ? origin : null
}
export function imageSet(base: string, path: string, sizes: readonly string[]) {
  return sizes.map((size) => base + size + path + ' ' + size.slice(1) + 'w').join(',')
}
export function profileImage(path: string, size: 'w185' | 'h632') {
  const base = imageBase(path)
  return base ? base + size + path : undefined
}
