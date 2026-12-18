import { useLayoutEffect, useMemo, useRef, useState, lazy, Suspense } from 'react'
import { useLocation } from 'react-router'
import type { Mode } from '../../types/films'
import type { Identity, Entry, Metadata } from './store'
import { analyse } from './analysis'
import { journey } from './journey'
import { Passport } from './Passport'
import './exploration.css'
const Geography = lazy(() => import('./Geography'))
const visits = new Map<string, { top: number; country: string }>()
export default function Exploration({
  films,
  diary,
  meta,
  mode,
  passport,
  running,
}: {
  films: Identity[]
  diary: Entry[]
  meta: Map<number, Metadata>
  mode: Mode
  passport: boolean
  running: boolean
}) {
  const location = useLocation()
  const key = mode + location.pathname + location.key
  const [saved] = useState(() => visits.get(key))
  const prior = useRef(saved)
  const [selected, pick] = useState(saved?.country ?? '')
  const data = useMemo(() => analyse(films, diary, meta), [films, diary, meta])
  const book = useMemo(() => journey(data.watched, meta, mode), [data, meta, mode])
  const content = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!prior.current || !films.length || !content.current) return
    const restore = () => {
      if (!prior.current || !content.current?.querySelector('header')) return
      window.scrollTo({ top: prior.current.top, behavior: 'instant' })
      prior.current = undefined
    }
    const observer = new ResizeObserver(restore)
    observer.observe(content.current)
    restore()
    return () => observer.disconnect()
  }, [films.length])
  return (
    <div
      className="explore paper"
      ref={content}
      onClickCapture={(event) => {
        if (!(event.target instanceof Element) || !event.target.closest('a')) return
        if (visits.size >= 16) visits.delete(visits.keys().next().value!)
        visits.set(key, { top: window.scrollY, country: selected })
      }}
    >
      {passport ? (
        <Passport book={book} />
      ) : (
        <Suspense fallback={<p>Opening your map…</p>}>
          <Geography
            data={data}
            meta={meta}
            book={book}
            selected={selected}
            pick={pick}
            running={running}
          />
        </Suspense>
      )}
    </div>
  )
}
