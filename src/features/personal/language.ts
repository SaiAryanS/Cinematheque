const names = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' })
export function language(code: string) {
  try {
    return names.of(code) ?? 'Unidentified language'
  } catch {
    return 'Unidentified language'
  }
}
