import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { AlertCircle } from 'lucide-react'
import { FilmFrame } from '../../shared/ui/FilmFrame'
import { Action, Label, Wordmark } from '../../shared/ui/Primitives'
import { entranceSequence } from '../../shared/motion/reveal'
import { timing } from '../../shared/motion/timing'
import { frames } from '../../mocks/frames'
import { useMuseum } from '../../state/museum'
import './showcase.css'

const colours = ['burgundy', 'ivory', 'midnight', 'rose', 'gold', 'ink'] as const
const tokens = getComputedStyle(document.documentElement)

function MotionStudy() {
  const study = useRef<HTMLDivElement>(null)
  const cleanup = useRef<() => void>(undefined)
  useEffect(() => () => cleanup.current?.(), [])
  function replay() {
    cleanup.current?.()
    if (study.current) cleanup.current = entranceSequence(study.current)
  }
  return (
    <div className="specimen" ref={study}>
      <div>
        <div data-reveal-text="">
          <Label>03 / Motion</Label>
          <h2>Light & shadow</h2>
          <p>
            Text rises while the image reveals from top to bottom. Reduced motion keeps the frame
            still.
          </p>
        </div>
        <dl className="my-6">
          {Object.entries(timing).map(([name, duration]) => (
            <div className="flex justify-between border-b border-current/20 py-2" key={name}>
              <dt className="capitalize">{name}</dt>
              <dd>
                <Label>{duration * 1000} ms</Label>
              </dd>
            </div>
          ))}
        </dl>
        <Action onClick={replay}>Replay entrance</Action>
      </div>
      <div data-reveal-image="">
        <FilmFrame frame={frames[1]} number="02" />
      </div>
    </div>
  )
}

export default function Showcase() {
  const open = useMuseum((s) => s.open)
  return (
    <article className="showcase">
      <title>Design system — Cinematheque</title>
      <Label>Internal · Phase 0</Label>
      <h1 className="heading">Design system</h1>
      <nav aria-label="Specimens" className="flex flex-wrap gap-6">
        <a className="text-link" href="#palette">
          Colour
        </a>
        <a className="text-link" href="#type">
          Type & controls
        </a>
        <a className="text-link" href="#motion">
          Motion
        </a>
      </nav>
      <section id="palette">
        <Label>01 / Colour</Label>
        <h2>Archive palette</h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {colours.map((name) => (
            <li key={name}>
              <div
                className="h-24 border border-current/40 mb-3"
                style={{ background: `var(--${name})` }}
              />
              <strong className="block font-normal capitalize">{name}</strong>
              <Label>{tokens.getPropertyValue('--' + name)}</Label>
            </li>
          ))}
        </ul>
        <p className="mt-6">
          Use ivory on burgundy for text and focus. Reserve rose and gold for ornaments. Paper
          surfaces use midnight text and burgundy actions.
        </p>
      </section>
      <section className="paper specimen" id="type">
        <div>
          <Label>02 / Type & controls</Label>
          <h2>
            The silent <em>era</em>
          </h2>
          <p>
            Cormorant Garamond sets the headline. Inter carries the commentary. IBM Plex Mono
            records the details.
          </p>
          <h3>Film record</h3>
          <Label>Sample · 1926 · 35 mm · 82 min</Label>
          <hr />
          <div className="flex flex-wrap gap-5 items-center">
            <Action onClick={() => open('guide')}>Museum guide</Action>
            <Link className="text-link" to="/">
              Entrance
            </Link>
          </div>
        </div>
        <div>
          <Wordmark />
          <hr />
          <Label>Focus specimen</Label>
          <div className="mt-4 mb-8">
            <a className="text-link focus-example" href="#motion">
              Jump to motion
            </a>
          </div>
          <Label>Loading</Label>
          <p role="status" className="my-3">
            Preparing the next frame…
          </p>
          <Label>Error</Label>
          <p className="flex gap-2 items-center mt-3">
            <AlertCircle size={18} aria-hidden="true" />
            Frame unavailable.
          </p>
        </div>
      </section>
      <section id="motion">
        <MotionStudy />
      </section>
    </article>
  )
}
