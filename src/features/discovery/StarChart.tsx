import { ConnectionLine } from '../../shared/ui/ConnectionLine'
import { useLayoutEffect, useRef, useState } from 'react'
import { Artwork, type Collection } from '../films/Parts'
import { key, type Star } from './constellation'

// Paired sectors reserve a label box per star. Additional stars fill the gaps without moving the first eight.
const slots = [
  [216, 148],
  [106, 322],
  [216, 496],
  [500, 565],
  [784, 496],
  [894, 322],
  [784, 148],
  [500, 79],
  [299, 54],
  [299, 590],
  [701, 590],
  [701, 54],
] as const
// Cluster related subjects within each batch so expansion leaves existing sectors intact.
function cluster(nodes: Star[]) {
  const sector = (n: Star) => {
    if (n.kind === 'Film') return '0' + n.evidence[0]?.type
    if (n.kind === 'Director' || n.kind === 'Actor') return '1'
    if (n.kind === 'Theme' || n.kind === 'Interest') return '2'
    return '3' + n.kind
  }
  return nodes.sort((a, b) => sector(a).localeCompare(sector(b)))
}
const marks = {
  Film: '◉',
  Director: '✦',
  Actor: '✧',
  Theme: '◇',
  Movement: '△',
  Region: '◎',
  Country: '◎',
  Museum: '✴',
  Archive: '✴',
  Interest: '◇',
  Era: '◷',
  Exhibition: '□',
}

export function StarChart({
  center,
  stars,
  selected,
  choose,
  collection,
  positive,
}: {
  center: Star
  stars: Star[]
  selected: Star
  choose: (star: Star) => void
  collection: Collection
  positive: Set<number>
}) {
  const ordered = [...cluster(stars.slice(0, 8)), ...cluster(stars.slice(8))]
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number }>(null)
  const moved = useRef(false)
  const [custom, scale] = useState<number>()
  const [fit, resize] = useState(1)
  const zoom = custom ?? fit
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !window.ResizeObserver) return
    const observer = new ResizeObserver(() =>
      resize(Math.min(1, Math.max(0.76, Math.min(el.clientWidth / 1000, el.clientHeight / 644)))),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  function home() {
    const el = ref.current
    if (el) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2
    }
  }
  useLayoutEffect(home, [zoom, center])
  function pan(x: number, y: number) {
    ref.current?.scrollBy({ left: x, top: y })
  }
  function node(n: Star, x: number, y: number, core = false) {
    const active = key(n) === key(selected)
    const bright = !!n.film && positive.has(n.film.id)
    return (
      <button
        type="button"
        className={core ? 'sky-star sky-core' : 'sky-star'}
        key={key(n)}
        style={{ left: x, top: y }}
        aria-pressed={active}
        aria-label={[
          n.kind,
          n.name,
          n.film?.year,
          bright ? 'Liked or highly rated' : '',
          n.evidence[0]?.explanation,
        ]
          .filter(Boolean)
          .join(' · ')}
        title={n.name}
        data-bright={bright}
        onClick={(e) => {
          if (!e.detail || !moved.current) choose(n)
        }}
      >
        {core && n.film?.poster ? (
          <Artwork key={n.id} film={n.film} collection={collection} />
        ) : (
          <span aria-hidden="true">{marks[n.kind]}</span>
        )}
        <small>
          {n.kind} {n.film?.year} {bright ? '★' : ''}
        </small>
        <strong>{n.name}</strong>
      </button>
    )
  }
  return (
    <>
      <div className="sky-tools" aria-label="Chart controls" role="group">
        <button
          onClick={() => scale(Math.max(0.7, zoom - 0.15))}
          disabled={zoom <= 0.7}
          aria-label="Zoom out"
        >
          −
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button
          onClick={() => scale(Math.min(1.75, zoom + 0.15))}
          disabled={zoom >= 1.75}
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          onClick={() => {
            scale(undefined)
            home()
          }}
        >
          Recentre
        </button>
        {(['Left', 'Up', 'Down', 'Right'] as const).map((d, i) => (
          <button
            key={d}
            aria-label={'Pan ' + d}
            onClick={() =>
              pan(i === 0 ? -180 : i === 3 ? 180 : 0, i === 1 ? -140 : i === 2 ? 140 : 0)
            }
          >
            {['←', '↑', '↓', '→'][i]}
          </button>
        ))}
      </div>
      <div
        className="sky-window"
        ref={ref}
        role="group"
        aria-label="Cinematic constellation"
        tabIndex={0}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          moved.current = false
          if (e.pointerType !== 'mouse' || e.button !== 0) return
          const el = e.currentTarget
          drag.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            left: el.scrollLeft,
            top: el.scrollTop,
          }
        }}
        onPointerMove={(e) => {
          const start = drag.current
          if (!start || !e.buttons || start.id !== e.pointerId) return
          const dx = e.clientX - start.x,
            dy = e.clientY - start.y
          if (!moved.current && Math.hypot(dx, dy) < 5) return
          moved.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          e.currentTarget.scrollLeft = start.left - dx
          e.currentTarget.scrollTop = start.top - dy
        }}
        onPointerUp={() => {
          drag.current = null
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
      >
        <div className="sky-bounds" style={{ width: 1000 * zoom, height: 644 * zoom }}>
          <div
            className="sky-plane"
            data-compact={zoom < 0.85}
            style={{ transform: 'scale(' + zoom + ')' }}
          >
            <svg width="1000" height="644" aria-hidden="true" fill="none">
              <g stroke="currentColor" opacity=".2">
                <ellipse cx="500" cy="322" rx="397" ry="244" strokeDasharray="1 7" />
                <ellipse cx="500" cy="322" rx="297" ry="178" strokeDasharray="2 9" />
                <circle cx="500" cy="322" r="119" />
              </g>
              {ordered.map((n, i) => {
                const [x, y] = slots[i]!
                const active = key(n) === key(selected)
                return (
                  <ConnectionLine
                    key={key(n)}
                    from={[500, 322]}
                    to={[x, y]}
                    active={active}
                    reading={n.evidence.every((e) => e.kind === 'Reading')}
                  />
                )
              })}
            </svg>
            {node(center, 500, 322, true)}
            {ordered.map((n, i) => node(n, slots[i]![0], slots[i]![1]))}
          </div>
        </div>
      </div>
      <p className="sky-key">
        Solid lines carry a record. Dashes mark a reading. Stars mark films you liked or rated at
        least 4/5.
      </p>
    </>
  )
}
