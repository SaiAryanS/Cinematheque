import { memo, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { Group, analyse } from './analysis'
import { mean } from './analysis'
import { preference } from './identity'
import type { Identity } from './store'
import { Link } from 'react-router'

type Data = ReturnType<typeof analyse>
const turn = Math.PI * 2
const point = (r: number, a: number) =>
  [r * Math.sin(a), -r * Math.cos(a)].map((n) => n.toFixed(2)).join(',')
export function shapes(data: Data, ratings = true) {
  const genres = data.ranked('Genres').slice(0, 12)
  const decades = data.ranked('Release decade').sort(([a], [b]) => a.localeCompare(b))
  const directors = data
    .ranked('Directors')
    .filter(([, g]) => g.count >= 2)
    .slice(0, 8)
  const count = data.ranked('Production countries').length
  const peak = Math.max(1, ...genres.map(([, g]) => g.count))
  const sectors = genres.map(([name, g], i) => {
    const spread = turn / genres.length
    const angle = i * spread
    const size = 100 + 139 * Math.sqrt(g.count / peak)
    const width = Math.min(1.3, spread * 0.77)
    const average = ratings && g.ratings.length >= 3 ? mean(g.ratings) : null
    const density = average === null ? 12 : 12 + Math.round(average * 3)
    const lines = Array.from({ length: density }, (_, j) => {
      const t = (j + 1) / density
      const reach = size * (0.69 + 0.31 * t)
      const a = angle + width * (1 - t) * 0.2
      const arc = width * (0.15 + 0.58 * t)
      return (
        'M' +
        point(67, angle - width * 0.3 * t) +
        ' C' +
        point(reach * 0.87, a - arc) +
        ' ' +
        point(reach * 1.08, a - arc * 0.27) +
        ' ' +
        point(reach, a) +
        ' C' +
        point(reach * 1.08, a + arc * 0.27) +
        ' ' +
        point(reach * 0.86, a + arc) +
        ' ' +
        point(67, angle + width * 0.3 * t)
      )
    }).join(' ')
    const hit =
      'M' +
      point(66, angle - width * 0.4) +
      ' L' +
      point(249, angle - width * 0.4) +
      ' A249 249 0 0 1 ' +
      point(249, angle + width * 0.4) +
      ' L' +
      point(66, angle + width * 0.4) +
      ' Z'
    return { key: 'genre' + name, g, angle, size, lines, hit }
  })
  const nodes = directors.map(([, g], i) => ({
    key: 'director' + (g.id ?? g.label),
    g,
    a: (turn * i) / directors.length,
    r: 5 + 8 * Math.sqrt(g.count / directors[0]![1].count),
  }))
  return { sectors, nodes, decades, count }
}
function label(g: Group) {
  return (
    g.label +
    ' · ' +
    g.count +
    ' films' +
    (g.ratings.length >= 3
      ? ' · ★ ' + mean(g.ratings)?.toFixed(2) + ' from ' + g.ratings.length + ' ratings'
      : '')
  )
}
const Plate = memo(function Plate({
  art,
  active,
  preview,
  choose,
}: {
  art: ReturnType<typeof shapes>
  active: string
  preview: (s: string) => void
  choose: (s: string) => void
}) {
  function control(k: string, g: Group) {
    return {
      role: 'button',
      tabIndex: 0,
      'aria-label': label(g),
      onMouseEnter: () => preview(k),
      onMouseLeave: () => preview(''),
      onFocus: () => preview(k),
      onBlur: () => preview(''),
      onClick: () => choose(k),
      onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          choose(k)
        }
        if (e.key === 'Escape') {
          preview('')
          choose('')
        }
      },
    }
  }
  return (
    <svg
      className="dna-plate"
      viewBox={
        !art.sectors.length && !art.nodes.length && !art.count
          ? '-90 -90 180 180'
          : '-306 -306 612 612'
      }
      role="group"
      aria-label="Cinematic fingerprint. Select a genre or director to see films."
      fill="none"
    >
      <g stroke="currentColor" strokeWidth=".7" aria-hidden="true">
        {[65, 70, 248, 253, 277, 281].map((r) => (
          <circle r={r} key={r} strokeOpacity={r === 277 ? 0.8 : 0.42} />
        ))}
        <path d="M-302 0H302M0 -302V302" opacity=".3" strokeDasharray="2 5" />
        {art.decades.map(([decade, g], i) => (
          <circle
            key={decade}
            r={12 + (48 * (i + 0.5)) / art.decades.length}
            strokeWidth={
              0.6 +
              (Math.min(4, 34 / art.decades.length) * g.count) /
                Math.max(...art.decades.map((d) => d[1].count))
            }
          />
        ))}
        {Array.from({ length: art.count }, (_, i) => (
          <path
            key={i}
            d={'M' + point(283, (i * turn) / art.count) + 'L' + point(296, (i * turn) / art.count)}
            strokeWidth="2"
          />
        ))}
      </g>
      {art.sectors.map(({ key, g, lines, hit, angle, size }) => (
        <g
          key={key}
          {...control(key, g)}
          className="dna-mark"
          data-active={!active || active === key}
        >
          <path d={lines} stroke="currentColor" strokeWidth=".87" />
          <path
            d={'M' + point(71, angle) + ' L' + point(size, angle)}
            stroke="currentColor"
            strokeWidth=".85"
          />
          <path d={hit} fill="transparent" className="dna-target" />
        </g>
      ))}
      {art.nodes.map(({ key, g, r, a }) => (
        <g
          key={key}
          {...control(key, g)}
          className="dna-mark"
          data-active={!active || active === key}
          transform={'rotate(' + (a * 360) / turn + ') translate(0 -265)'}
        >
          <circle r={r + 3} stroke="currentColor" strokeWidth=".8" />
          <path d={'M0 ' + -r + ' L' + r + ' 0 0 ' + r + ' ' + -r + ' 0 Z'} fill="currentColor" />
          <circle r="24" fill="transparent" className="dna-target" />
        </g>
      ))}
    </svg>
  )
})
export function Engraving({
  data,
  gallery,
}: {
  data: Data
  gallery: (films: Identity[]) => ReactNode
}) {
  const art = useMemo(() => shapes(data), [data])
  const [hover, preview] = useState('')
  const [selection, choose] = useState('')
  const elements = [...art.sectors, ...art.nodes]
  const selected = elements.find((v) => v.key === selection)
  const current = elements.find((v) => v.key === hover) ?? selected
  if (!elements.length && !art.decades.length && !art.count)
    return (
      <div className="dna-wait">
        <i>01</i>
        <p>Your first film details will begin the engraving.</p>
        <Link to="/archive/library">Open Library →</Link>
      </div>
    )
  return (
    <div className="dna-engraving">
      <Plate art={art} active={current?.key ?? ''} preview={preview} choose={choose} />
      <p className="dna-readout" aria-live="polite">
        {current
          ? label(current.g)
          : elements.length
            ? 'Select a petal or diamond to explore'
            : 'Release and country data only'}
      </p>
      <div className="dna-key">
        {art.sectors.length > 0 && (
          <p>
            Petals · Up to twelve leading genres, clockwise by count. Longer petals indicate more
            films. Extra lines reflect higher average ratings from three or more ratings.
          </p>
        )}
        {art.decades.length > 0 && (
          <p>
            Rings · Release decades from earliest at the centre to latest. Heavier rings hold more
            films.
          </p>
        )}
        {art.nodes.length > 0 && (
          <p>Diamonds · Up to eight recurring directors, sized by film count.</p>
        )}
        {art.count > 0 && <p>Outer ticks · One per production country ({art.count}).</p>}
      </div>
      {selected && (
        <div className="dna-selection">
          <button
            onClick={() => {
              preview('')
              choose('')
            }}
          >
            Return to full fingerprint ×
          </button>
          <h3>{selected.g.label}</h3>
          {gallery([...selected.g.records].sort(preference).slice(0, 3))}
        </div>
      )}
      <details>
        <summary>Read the engraving as text</summary>
        {elements.map((v) => (
          <button className="dna-option" key={v.key} onClick={() => choose(v.key)}>
            {label(v.g)}
          </button>
        ))}
        {art.decades.map(([d, g]) => (
          <p key={d}>
            {d} · {g.count} films
          </p>
        ))}
      </details>
    </div>
  )
}
