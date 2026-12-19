import { litFrame } from '../colour/lighting'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Action, Label } from '../../shared/ui/Primitives'
import { FilmFrame } from '../../shared/ui/FilmFrame'
import { frames } from '../../mocks/frames'
import { createReel } from '../../data/reel'
import { useNavigate } from 'react-router'
import { entranceSequence } from '../../shared/motion/reveal'
import './entrance.css'

const reel = createReel(frames)
const formatNumber = (value: number) => String(value).padStart(2, '0')

function FrameViewer() {
  const [position, setPosition] = useState(0)
  const { frame, index } = reel.at(position)
  const number = formatNumber(index + 1)
  function step(direction: 1 | -1) {
    setPosition((current) => current + direction)
  }
  return (
    <figure className="viewer" aria-label="Entrance studies">
      <div ref={litFrame} className="gate" data-reveal-image="">
        <FilmFrame frame={frame} number={number} />
      </div>
      <figcaption>
        <span aria-live="polite" aria-atomic="true" className="caption">
          <Label>
            Frame {number} <span className="slash">/</span> {formatNumber(reel.length)}
          </Label>
          <em>{frame.title}</em>
        </span>
        <span className="flex gap-2 sm:gap-3">
          <button
            type="button"
            className="circle"
            aria-label="Previous frame"
            onClick={() => step(-1)}
          >
            <ArrowLeft size={20} strokeWidth={1.4} aria-hidden="true" />
          </button>
          <button type="button" className="circle" aria-label="Next frame" onClick={() => step(1)}>
            <ArrowRight size={20} strokeWidth={1.4} aria-hidden="true" />
          </button>
        </span>
      </figcaption>
    </figure>
  )
}

export function Entrance() {
  const navigate = useNavigate()
  const entering = useRef(false)
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (root.current) return entranceSequence(root.current)
  }, [])
  return (
    <section className="entrance" ref={root} aria-labelledby="headline">
      <title>Cinematheque — The Art of Storytelling</title>
      <div className="intro">
        <div className="eyebrow" data-reveal-text="">
          <Label>A digital museum of cinema</Label>
        </div>
        <h1 id="headline">
          <span data-reveal-text="">For the love</span>{' '}
          <span data-reveal-text="">
            of <em>cinema.</em>
          </span>
        </h1>
        <p data-reveal-text="">
          An exploration of the stories, people and frames that make us feel.
        </p>
        <div data-reveal-text="">
          <Action
            onClick={() => {
              if (!entering.current) {
                entering.current = true
                void navigate('/lobby', { state: { project: true } })
              }
            }}
          >
            Enter the museum
          </Action>
        </div>
      </div>
      <FrameViewer />
    </section>
  )
}
