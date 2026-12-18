import type { Identity, Metadata } from './store'

export type Affinity = {
  name: string
  reason: string
  evidence: string
  examples: Identity[]
  score: number
  exhibition: number
}
export function preference(a: Identity, b: Identity) {
  return (
    Number(!!b.liked) - Number(!!a.liked) ||
    (b.rating ?? 0) - (a.rating ?? 0) ||
    a.key.localeCompare(b.key)
  )
}

export function interpret(watched: Identity[], meta: Map<number, Metadata>) {
  const candidates: Affinity[] = []
  const n = watched.length
  const info = (f: Identity) => meta.get(f.tmdb ?? 0)
  const genres = watched.filter((f) => info(f)?.genres?.length)
  if (n < 12 || genres.length < Math.max(10, n * 0.6)) return candidates
  const enough = (rows: Identity[]) => rows.length >= Math.max(10, n * 0.6)
  function add(
    name: string,
    reason: string,
    evidence: string,
    support: Identity[],
    strength: number,
    exhibition: number,
    distinct?: (f: Identity) => string,
  ) {
    if (support.length < 5) return
    const rated = support.flatMap((f) => (f.rating ? [f.rating] : []))
    const likes = support.filter((f) => f.liked).length
    const bonus =
      rated.length >= 5 ? (rated.reduce((sum, x) => sum + x, 0) / rated.length - 3) / 2 : 0
    const score = Math.min(1, strength) * 0.84 + bonus * 0.1 + (likes / support.length) * 0.06
    const ordered = [...support].sort(preference)
    const seen = new Set<string>()
    const examples: Identity[] = []
    if (distinct)
      for (const f of ordered) {
        const key = distinct(f)
        if (!seen.has(key)) {
          seen.add(key)
          examples.push(f)
        }
        if (examples.length === 5) break
      }
    for (const f of ordered) {
      if (examples.length === 5) break
      if (!examples.includes(f)) examples.push(f)
    }
    candidates.push({ name, reason, evidence, examples, score, exhibition })
  }
  const themes: [string, string[], number, string, number][] = [
    [
      'The Humanist',
      ['Drama'],
      0.52,
      'A face held in close-up, a conversation left unfinished. Drama is a recurring way into your collection.',
      0,
    ],
    [
      'The Romantic',
      ['Romance'],
      0.24,
      'Again and again, your films make room for the distance between two people and the small gestures that close it.',
      1,
    ],
    [
      'The Dreamer',
      ['Fantasy', 'Science Fiction'],
      0.3,
      'Your collection often steps beyond the familiar. Imagined worlds give ordinary questions a different scale.',
      2,
    ],
    [
      'The Visual Poet',
      ['Animation'],
      0.2,
      'You often choose worlds built one image at a time. In animation, even the weight of a gesture is an artistic decision.',
      2,
    ],
    [
      'The Suspense Seeker',
      ['Thriller', 'Mystery'],
      0.35,
      'Your shelves are full of withheld information. A glance or a cut can change the meaning of the entire scene.',
      2,
    ],
    [
      'The Observer',
      ['Documentary'],
      0.18,
      'You return to the encounter between a camera and the world it records. The act of looking becomes part of the story.',
      0,
    ],
  ]
  for (const [name, labels, threshold, reason, room] of themes) {
    const support = genres.filter((f) => info(f)!.genres!.some((g) => labels.includes(g)))
    const share = support.length / genres.length
    if (share >= threshold)
      add(
        name,
        reason,
        support.length +
          ' of ' +
          genres.length +
          ' films with genre data include ' +
          labels.join(' or ') +
          '.',
        support,
        share / (threshold * 1.65),
        room,
      )
  }
  const dated = watched.filter((f) => f.year ?? info(f)?.year)
  const year = (f: Identity) => f.year ?? info(f)!.year!
  if (enough(dated)) {
    const early = dated.filter((f) => year(f) < 1980)
    const late = dated.filter((f) => year(f) >= 2010)
    if (early.length / dated.length >= 0.35)
      add(
        'The Classicist',
        'Earlier eras remain in regular conversation on your shelves. Changes in sound, framing and pace sit side by side.',
        early.length + ' of ' + dated.length + ' dated releases predate 1980.',
        early,
        early.length / dated.length / 0.65,
        2,
      )
    if (late.length / dated.length >= 0.7)
      add(
        'The Contemporary Explorer',
        'The centre of gravity in your archive lies close to the present. Recent films provide most of its images and voices.',
        late.length + ' of ' + dated.length + ' dated releases are from 2010 onward.',
        late,
        late.length / dated.length,
        0,
      )
  }
  const places = watched.filter((f) => info(f)?.countries?.length && info(f)?.language)
  const countries = new Set(places.flatMap((f) => info(f)!.countries!))
  const languages = new Set(places.map((f) => info(f)!.language))
  if (enough(places) && countries.size >= 6 && languages.size >= 4) {
    const spread = places.length
    const distinct = (f: Identity) => info(f)!.language!
    const major = Math.max(
      ...[...languages].map((l) => places.filter((f) => distinct(f) === l).length),
    )
    if (major / spread <= 0.8)
      add(
        'The World Explorer',
        'Listen across these films and the sound of everyday life changes. Your collection moves among several filmmaking traditions.',
        countries.size +
          ' production countries and ' +
          languages.size +
          ' original languages across ' +
          spread +
          ' films with both fields.',
        places,
        1 - major / spread + 0.3,
        0,
        distinct,
      )
  }
  const credits = watched.filter((f) => info(f)?.directors?.length)
  if (enough(credits)) {
    const directors = new Map<string, { name: string; works: Identity[] }>()
    for (const f of credits)
      for (const d of info(f)!.directors!) {
        const key = String(d.id ?? d.name)
        const record: { name: string; works: Identity[] } = directors.get(key) ?? {
          name: d.name,
          works: [],
        }
        if (record.works.at(-1) !== f) record.works.push(f)
        directors.set(key, record)
      }
    const lead = [...directors.values()].sort(
      (a, b) => b.works.length - a.works.length || a.name.localeCompare(b.name),
    )[0]
    if (lead && lead.works.length >= Math.max(5, Math.sqrt(credits.length) * 0.5)) {
      add(
        'The Auteur Devotee',
        'One signature keeps reappearing. Seen together, these films let you follow the choices ' +
          lead.name +
          ' makes from one production to the next.',
        lead.works.length +
          ' films by ' +
          lead.name +
          ' among ' +
          credits.length +
          ' with directing credits.',
        lead.works,
        lead.works.length / Math.max(7, Math.sqrt(credits.length) * 0.75),
        2,
      )
    }
  }
  const frequency = new Map<string, number>()
  for (const f of genres)
    for (const g of new Set(info(f)!.genres)) frequency.set(g, (frequency.get(g) ?? 0) + 1)
  const recurring = [...frequency].filter(([, count]) => count >= Math.max(3, genres.length * 0.08))
  if (recurring.length >= 6 && genres.length >= 20) {
    const labels = new Set(recurring.map(([label]) => label))
    const group = (f: Identity) => info(f)!.genres!.find((g) => labels.has(g))
    add(
      'The Genre Adventurer',
      'There is no single rhythm to your collection. Films that invite quite different kinds of attention keep finding their way back.',
      recurring.length +
        ' genres each appear in at least ' +
        Math.max(3, Math.ceil(genres.length * 0.08)) +
        ' of ' +
        genres.length +
        ' films with genre data.',
      genres.filter((f) => group(f)),
      recurring.length / 12,
      1,
      (f) => group(f)!,
    )
  }
  return candidates.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, 4)
}
