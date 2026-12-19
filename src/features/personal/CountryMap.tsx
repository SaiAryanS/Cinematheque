import { memo, useMemo, useRef, useState } from 'react'
import borders from './countries.json'
import type { Group } from './analysis'
import type { Slug } from '../atlas/regions'

const galleries: Record<string, Slug> = {
  IN: 'india',
  JP: 'japan',
  KR: 'south-korea',
  HK: 'hong-kong',
  CN: 'mainland-china-and-taiwan',
  TW: 'mainland-china-and-taiwan',
  FR: 'france',
  IT: 'italy',
  GB: 'united-kingdom',
  US: 'united-states',
  DE: 'germany',
  IR: 'iran',
  AR: 'latin-america',
  BR: 'latin-america',
  MX: 'latin-america',
}
const names = new Intl.DisplayNames(['en'], { type: 'region' })
const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
const aliases = new Map<string, string>()
for (const place of borders) {
  for (const label of [place.name, ...place.aliases]) aliases.set(normalize(label), place.code)
  if (/^[A-Z]{2}$/.test(place.code))
    aliases.set(normalize(names.of(place.code) ?? place.name), place.code)
}
for (const [name, code] of Object.entries({
  USA: 'US',
  UK: 'GB',
  'United States of America': 'US',
  'South Korea': 'KR',
  'North Korea': 'KP',
  Russia: 'RU',
  'Hong Kong': 'HK',
  Taiwan: 'TW',
  China: 'CN',
  Iran: 'IR',
  'Czech Republic': 'CZ',
  Turkey: 'TR',
  'Viet Nam': 'VN',
  Macao: 'MO',
  Bolivia: 'BO',
  Venezuela: 'VE',
  Palestine: 'PS',
  'Republic of the Congo': 'CG',
  'Democratic Republic of the Congo': 'CD',
  Kosovo: 'XK',
}))
  aliases.set(normalize(name), code)
export function codeFor(name: string) {
  const code = aliases.get(normalize(name))
  return code === '-99' ? undefined : code
}
export const galleryFor = (name: string) => galleries[codeFor(name) ?? '']
const legend = ['No recorded link', '1', '2–4', '5–14', '15–49', '50+']
const shade = (n: number) => (n === 0 ? 0 : n === 1 ? 1 : n < 5 ? 2 : n < 15 ? 3 : n < 50 ? 4 : 5)
type Places = Map<string, Group>
export const CountryMap = memo(function CountryMap({
  linked,
  places,
  selected,
  pick,
}: {
  linked?: Set<string>
  places: Places
  selected: string
  pick: (name: string) => void
}) {
  const [hover, preview] = useState('')
  const [query, search] = useState('')
  const svg = useRef<SVGSVGElement>(null)
  const map = useMemo(() => {
    const keys = new Map<string, string>()
    for (const country of places.keys()) {
      const code = codeFor(country)
      if (code) keys.set(code, country)
    }
    const paths = borders
      .map((b) => {
        const name = keys.get(b.code) ?? b.name
        return { ...b, name, count: places.get(name)?.count ?? 0 }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
    const list = [...new Set([...places.keys(), ...paths.map((p) => p.name)])]
    return { paths, list }
  }, [places])
  const choices = useMemo(
    () => map.list.filter((name) => normalize(name).includes(normalize(query))),
    [map, query],
  )
  const focused = hover || selected
  const count = (name: string) => places.get(name)?.count ?? 0
  const describe = (name: string) =>
    name +
    ' · ' +
    (count(name)
      ? count(name) + (count(name) === 1 ? ' film' : ' films')
      : 'No recorded association')
  const tab =
    map.paths.find((p) => p.name === selected)?.name ??
    map.paths.find((p) => p.count)?.name ??
    map.paths[0]?.name
  return (
    <div className="exp-chart">
      <div className="exp-map-tools">
        <p role="status">
          {focused
            ? describe(focused)
            : 'Choose a country. Use arrow keys to browse and Enter to select.'}
        </p>
        <button
          onClick={() => {
            pick('')
            preview('')
            search('')
          }}
        >
          Reset selection ×
        </button>
      </div>
      <div className="exp-viewport">
        <svg
          viewBox="0 0 10800 4500"
          ref={svg}
          role="group"
          aria-label="Production countries. Use arrow keys to move alphabetically and Enter to select."
        >
          <g
            stroke="currentColor"
            strokeOpacity=".18"
            strokeWidth="6"
            strokeDasharray="12 26"
            aria-hidden="true"
          >
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d={'M' + (i + 1) * 900 + ' 0v4500'} />
            ))}
            {Array.from({ length: 5 }, (_, i) => (
              <path key={i} d={'M0 ' + (750 + 900 * i) + 'h10800'} />
            ))}
          </g>
          {map.paths.map((p, i) => (
            <path
              key={p.code + p.name + i}
              className="exp-country"
              fillRule="evenodd"
              d={p.d}
              data-tone={shade(p.count)}
              data-linked={linked?.has(p.name)}
              role="button"
              aria-label={describe(p.name)}
              aria-pressed={selected === p.name}
              tabIndex={tab === p.name ? 0 : -1}
              onFocus={() => preview(p.name)}
              onBlur={() => preview('')}
              onMouseEnter={() => preview(p.name)}
              onMouseLeave={() => preview('')}
              onClick={() => pick(p.name)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  pick(p.name)
                  return
                }
                const step = ['ArrowRight', 'ArrowDown'].includes(e.key)
                  ? 1
                  : ['ArrowLeft', 'ArrowUp'].includes(e.key)
                    ? -1
                    : 0
                if (step) {
                  e.preventDefault()
                  svg.current
                    ?.querySelectorAll<SVGPathElement>('.exp-country')
                    [(i + step + map.paths.length) % map.paths.length]?.focus()
                }
              }}
            />
          ))}
          {map.paths
            .filter((p) => p.name === focused || p.name === selected)
            .map((p) => (
              <path
                key={'outline' + p.name}
                pointerEvents="none"
                d={p.d}
                fill="none"
                stroke={p.name === selected ? '#260609' : '#171311'}
                strokeWidth="22"
                strokeLinejoin="round"
                strokeDasharray={p.name === selected ? undefined : '36 20'}
              />
            ))}
        </svg>
      </div>
      <div className="exp-legend" aria-label="Unique watched films per production country">
        {legend.map((l, i) => (
          <span key={l}>
            <i data-tone={i} />
            {l}
          </span>
        ))}
      </div>
      <details className="exp-directory">
        <summary>Find a country by name</summary>
        <input
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          aria-label="Search production countries"
          placeholder="Search countries and territories"
        />
        <div>
          {choices.map((name) => (
            <button
              key={name}
              onClick={(e) => {
                pick(name)
                e.currentTarget.closest('details')?.removeAttribute('open')
              }}
              aria-pressed={selected === name}
            >
              {name} · {count(name) || '—'}
            </button>
          ))}
          {!choices.length && <p>No matching country. Try a different spelling.</p>}
        </div>
      </details>
    </div>
  )
})
