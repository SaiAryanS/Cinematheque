import { litFrame } from '../colour/lighting'
import { useLayoutEffect, useRef } from 'react'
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
  useLayoutEffect(() => {
    if (hero.current && mode === 'PUSH' && state?.project && !hash)
      return entranceSequence(hero.current)
  }, [mode, state, hash])
  return (
    <>
      <title>Grand Lobby — Cinematheque</title>
      <section className="lobby" ref={hero}>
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
        <div ref={litFrame} className="panorama" data-reveal-image="">
          <img src={frames[2].src} alt={frames[2].alt} fetchPriority="high" />
        </div>
      </section>
      <Link className="theatre-invitation" to="/theatre">
        <div>
          <Label>Interactive study</Label>
          <h2 className="heading">
            Aspect Ratio <em>Theatre</em>
          </h2>
          <span className="visit">
            Enter the theatre <ArrowRight size={18} />
          </span>
        </div>
        <img loading="lazy" src={frames[0].src} alt="" />
      </Link>
      <Gallery embedded />
      <section id="directory" tabIndex={-1} className="directory">
        <Label>Permanent collections</Label>
        <h2 className="heading">Museum directory</h2>
        <ol>
          {collections.map(([name, description, path, companion], i) => (
            <li key={path}>
              <Label>0{i + 1}</Label>
              <h3>
                <Link className="text-link" to={path}>
                  {name}
                </Link>
              </h3>
              <div>
                <p>{description}</p>
                {companion && (
                  <Link className="visit" to={companion[1]}>
                    {companion[0]} <ArrowRight size={18} />
                  </Link>
                )}
              </div>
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
  return (
    <section className="gallery paper" id="gallery" tabIndex={-1}>
      {!embedded && <title>Featured exhibitions — Cinematheque</title>}
      <div className="folio">
        <Label>Permanent exhibitions</Label>
        {!embedded && (
          <Link to="/lobby">
            Grand Lobby <ArrowRight size={16} />
          </Link>
        )}
      </div>
      <Heading className="heading">
        Featured <em>exhibitions</em>
      </Heading>
      {exhibitions.map((item) => (
        <article key={item.slug} id={item.slug} tabIndex={-1}>
          <Link className="study" to={'/exhibitions/' + item.slug}>
            <div ref={litFrame} data-aperture="" className="print">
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
