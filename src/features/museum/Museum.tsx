import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { Label } from '../../shared/ui/Primitives'
import { entranceSequence } from '../../shared/motion/reveal'
import { frames } from '../../mocks/frames'
import { collections, exhibitions, filmCount } from './content'
import './museum.css'

export function Lobby() {
  const hero = useRef<HTMLElement>(null)
  const { state, hash } = useLocation()
  const mode = useNavigationType()
  const [project] = useState(
    mode === 'PUSH' &&
      state?.project === true &&
      !hash &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [finished, setFinished] = useState(false)
  useLayoutEffect(() => {
    if (hero.current && project) return entranceSequence(hero.current)
  }, [project])
  return (
    <>
      <title>Grand Lobby — Cinematheque</title>
      <section className="lobby" ref={hero}>
        {project && !finished && (
          <div
            onAnimationEnd={(event) => {
              if (event.animationName === 'project') setFinished(true)
            }}
            className="shutter"
            aria-hidden="true"
          />
        )}
        <div className="folio">
          <Label>Grand Lobby</Label>
          <Link to="/lobby#directory">
            Museum directory <ArrowDown size={16} />
          </Link>
        </div>
        <div className="lobby-copy" data-reveal-text="">
          <h1>
            Cinema is a way of <em>seeing the world.</em>
          </h1>
          <div>
            <p>
              Across generations, languages and borders, moving images have captured the things we
              struggle to put into words. Cinematheque is a space to explore them.
            </p>
            <Link className="visit" to="/lobby#gallery">
              Explore exhibitions <ArrowDown size={18} />
            </Link>
          </div>
        </div>
        <div className="panorama" data-reveal-image="">
          <img src={frames[2].src} alt={frames[2].alt} fetchPriority="high" />
        </div>
      </section>
      <Gallery embedded />
      <section id="directory" tabIndex={-1} className="directory">
        <Label>Permanent collections · Five open</Label>
        <h2 className="heading">Museum directory</h2>
        <ol>
          {collections.map(([name, description], i) => (
            <li key={name}>
              <Label>0{i + 1}</Label>
              <h3>
                {i < 4 || i === 5 ? (
                  <Link
                    className="text-link"
                    to={i === 5 ? '/archive' : ['/films', '/directors', '/timeline', '/atlas'][i]!}
                  >
                    {name}
                  </Link>
                ) : (
                  name
                )}
              </h3>
              <p>
                <span className="label">{i < 4 || i === 5 ? 'Open' : 'Planned'}</span>
                <br />
                {description}
              </p>
            </li>
          ))}
        </ol>
        <Link to="/" className="visit">
          Return to the entrance <ArrowRight size={18} />
        </Link>
      </section>
    </>
  )
}

export function Gallery({ embedded = false }: { embedded?: boolean }) {
  const Heading = embedded ? 'h2' : 'h1'
  const Title = embedded ? 'h3' : 'h2'
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (!root.current || !window.IntersectionObserver) return
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view')
          observer.unobserve(entry.target)
        }
      }),
    )
    root.current.querySelectorAll('.print').forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])
  return (
    <section ref={root} className="gallery paper" id="gallery" tabIndex={-1}>
      {!embedded && <title>Featured exhibitions — Cinematheque</title>}
      <div className="folio">
        <Label>Permanent exhibitions · All open</Label>
        <Link to="/lobby">
          Grand Lobby <ArrowRight size={16} />
        </Link>
      </div>
      <Heading className="heading">
        Featured <em>exhibitions</em>
      </Heading>
      {exhibitions.map((item) => (
        <article key={item.slug} id={item.slug} tabIndex={-1}>
          <Link className="study" to={'/exhibitions/' + item.slug}>
            <div className="print">
              <img loading="lazy" src={item.src} alt={item.alt} width="1536" height="1024" />
            </div>
            <div>
              <Label>Exhibition {item.number}</Label>
              <Title>{item.title}</Title>
              <p>{item.introduction}</p>
              <span className="visit">
                Enter exhibition · {filmCount(item.slug)} films <ArrowRight size={18} />
              </span>
            </div>
          </Link>
        </article>
      ))}
    </section>
  )
}
