import { DNA } from './DNA'
import './dna.css'
import { memo, useMemo, useState, useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { Identity, Metadata, Entry } from './store'
import { analyse } from './analysis'
interface PortraitProps {
  films: Identity[]
  diary: Entry[]
  meta: Map<number, Metadata>
  live: boolean
  running: boolean
}

// Keep each drawing stable while a burst of catalogue writes arrives.
export function Portrait(props: PortraitProps) {
  const [snapshot, show] = useState(props)
  const latest = useRef(props)
  const batching = props.running
  useEffect(() => {
    latest.current = props
  }, [props])
  useEffect(() => {
    if (!batching) return
    const initial = requestAnimationFrame(() => show(latest.current))
    const timer = setInterval(() => show(latest.current), 800)
    return () => {
      cancelAnimationFrame(initial)
      clearInterval(timer)
    }
  }, [batching])
  return <PortraitContent {...(batching && snapshot.running ? snapshot : props)} />
}
const PortraitContent = memo(function PortraitContent({
  films,
  diary,
  meta,
  live,
  running,
}: PortraitProps) {
  const data = useMemo(() => analyse(films, diary, meta), [films, diary, meta])
  const { watched } = data
  const confirmed = new Set(
    watched
      .filter(
        (f) =>
          f.tmdb &&
          (f.status === 'confirmed' || (f.status === 'automatic' && meta.get(f.tmdb)?.enriched)),
      )
      .map((f) => f.tmdb),
  )
  return (
    <>
      <DNA
        data={data}
        meta={meta}
        live={live}
        running={running}
        confirmed={confirmed}
        films={films}
      />
      <div className="folio-band paper">
        <Link to="/archive/wrapped?studio=cinematic-dna">Create Cinematic DNA artwork →</Link>
      </div>
    </>
  )
})
