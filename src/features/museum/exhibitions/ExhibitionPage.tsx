import { observeFrame } from '../../../shared/motion/atmosphere'
import { litFrame } from '../../colour/lighting'
import { useLayoutEffect } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowUp, ArrowRight } from 'lucide-react'
import { Label } from '../../../shared/ui/Primitives'
import { Attribution } from '../../../shared/ui/Attribution'
import { useRequest } from '../../../data/films'
import type { Catalogue, Film, Status, Summary } from '../../../types/films'
import { useWatchlist } from '../../films/watchlist'
import { Artwork, Save, type Collection } from '../../films/Parts'
import { exhibitions, type Exhibition } from '../content'
import { programmes, type Selection } from './programme'
import '../../films/archive.css'
import './exhibition.css'

export default function ExhibitionPage() {
  const { slug } = useParams()
  const item = exhibitions.find((e) => e.slug === slug)
  const next = exhibitions.find((e) => e.slug === item?.next)

  if (!item)
    return (
      <section className="notice">
        <title>Exhibition unavailable — Cinematheque</title>
        <h1 className="heading">Exhibition unavailable</h1>
        <Link className="text-link" to="/exhibitions">
          Featured exhibitions
        </Link>
      </section>
    )
  return (
    <article className="exhibition" data-show={item.id}>
      <div className="preview" data-editorial="" data-field="" ref={observeFrame}>
        <title>{item.title + ' — Cinematheque'}</title>
        <div className="folio">
          <Label>Exhibition {item.number} / 03</Label>
          <Link to={'/exhibitions#' + slug}>
            All exhibitions <ArrowRight size={16} />
          </Link>
        </div>
        <h1 className="heading">{item.title}</h1>
        <div className="reading">
          <div className="print" ref={litFrame} data-aperture="">
            <img tabIndex={0} src={item.src} alt={item.alt} width="1536" height="1024" />
          </div>
          <div>
            <p>{item.essay}</p>
            <aside>
              <Label>Looking exercise</Label>
              <p>{item.exercise}</p>
            </aside>
          </div>
        </div>
      </div>
      <ProgrammeView item={item} />
      <div className="farewell">
        <Label>Closing reflection</Label>
        <p>{programmes[item.slug].reflection}</p>
        <div className="flex flex-wrap justify-between gap-5">
          <Link to="#contents" className="visit">
            Back to chapters <ArrowUp size={16} />
          </Link>
          {next && (
            <Link className="visit" to={'/exhibitions/' + next.slug}>
              Next · {next.title}
              <ArrowRight size={18} />
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

function useRecords(item: Exhibition) {
  const { centrepiece, closing } = programmes[item.slug]
  const meta = useRequest<Catalogue>('catalogue')
  const feature = useRequest<Film>('films/' + centrepiece.film.id)
  const finale = useRequest<Film>(closing ? 'films/' + closing.film.id : null)
  const rows = useRequest<Summary[]>('exhibitions/' + item.slug)
  const status = useRequest<Status>('status')
  return { status, meta, feature, rows, finale }
}
function ProgrammeView({ item }: { item: Exhibition }) {
  const records = useRecords(item)
  const programme = programmes[item.slug]
  return (
    <>
      <section className="curator paper" id="contents" tabIndex={-1}>
        <div>
          <Label>Curator’s essay</Label>
          <h2>{programme.subtitle}</h2>
        </div>
        <div>
          {programme.essay.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        <nav aria-label="Exhibition chapters">
          <Link to="#centrepiece">
            <Label>✦</Label>
            {programme.centrepiece.film.title}
          </Link>
          {programme.chapters.map((chapter, i) => (
            <Link key={chapter.id} to={'#' + chapter.id}>
              <Label>0{i + 1}</Label>
              {chapter.title}
            </Link>
          ))}
          {programme.closing && (
            <Link to="#closing">
              <Label>✦</Label>
              {programme.closing.film.title}
            </Link>
          )}
        </nav>
      </section>
      <Selections key={records.status.data?.mode} item={item} {...records} />
    </>
  )
}

function Selections({
  item,
  status,
  meta,
  feature,
  finale,
  rows,
}: { item: Exhibition } & ReturnType<typeof useRecords>) {
  const { centrepiece, chapters, closing } = programmes[item.slug]
  const list = useWatchlist(status.data?.mode)
  const collection = status.data &&
    meta.data && { meta: meta.data, mode: status.data.mode, list, back: '/films' }
  const partial =
    rows.data &&
    chapters.some((c) => c.works.some((w) => !rows.data?.some((f) => f.id === w.film.id)))
  const failures = [status, meta, feature, rows, finale].filter((r) => r.error)
  // A direct fragment visit can precede this lazy route's first commit.
  useLayoutEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1))
    if (target) {
      target.focus({ preventScroll: true })
      target.scrollIntoView()
    }
  }, [])
  return (
    <>
      <section id="centrepiece" tabIndex={-1} className="centrepiece">
        <div className="folio">
          <Label>Centrepiece · Exhibition {item.number}</Label>
          <Link to="/films">
            Film Archive <ArrowRight size={16} />
          </Link>
        </div>
        {status.data?.mode === 'fixture' && (
          <p>Fixture mode · Titles and years only. Live artwork is off.</p>
        )}
        {failures.length || partial ? (
          <div role="alert" className="py-4">
            {failures[0]?.error ?? 'Some film records are unavailable.'}{' '}
            <button
              className="text-link"
              onClick={() => {
                failures.forEach((r) => r.retry())
                if (partial) rows.retry()
              }}
            >
              Try again
            </button>
          </div>
        ) : !collection || !feature.data || !rows.data ? (
          <p role="status">Opening film records…</p>
        ) : null}
        {list.warning && <p role="alert">{list.warning}</p>}
        <Panorama selection={centrepiece} film={feature.data} collection={collection} />
      </section>
      {chapters.map((chapter, i) => (
        <section
          tabIndex={-1}
          key={chapter.id}
          className={'chapter ' + (i === 1 ? '' : 'paper')}
          id={chapter.id}
        >
          <header>
            <div>
              <Label>Chapter 0{i + 1}</Label>
              <h2>{chapter.title}</h2>
            </div>
            <p>{chapter.introduction}</p>
          </header>
          <div className={'works ' + (chapter.works.length === 3 ? 'triptych' : 'pair')}>
            {chapter.works.map(({ film: ref, theme, note }) => {
              const film = rows.data?.find((row) => row.id === ref.id)
              return (
                <article className="work" key={ref.id}>
                  <Link
                    tabIndex={-1}
                    aria-hidden="true"
                    className="work-poster"
                    to={'/films/' + ref.id}
                  >
                    {collection && film ? (
                      <Artwork collection={collection} film={film} />
                    ) : (
                      <div className="film-art">
                        <span className="missing" aria-hidden="true">
                          ✦
                        </span>
                      </div>
                    )}
                  </Link>
                  <div className="work-caption">
                    <Link className="work-link" to={'/films/' + ref.id}>
                      <Label>
                        {ref.premiere ? ref.premiere + ' premiere · ' : ''}
                        {film?.year ?? ref.year}
                        {ref.premiere ? ' release' : ''}
                      </Label>
                      <h3>{film?.title ?? ref.title}</h3>
                    </Link>
                    {collection && film && <Save film={film} collection={collection} />}
                  </div>
                  <p>
                    {theme && <em className="block mb-2">{theme}</em>}
                    {note}
                  </p>
                </article>
              )
            })}
          </div>
        </section>
      ))}
      {closing && (
        <section id="closing" className="centrepiece" tabIndex={-1}>
          <div className="folio">
            <Label>Closing exhibit</Label>
            <em>{closing.title}</em>
          </div>
          <Panorama selection={closing} film={finale.data} collection={collection} lazy />
        </section>
      )}
      {status.data?.mode === 'live' && <Attribution />}
    </>
  )
}

function Panorama({
  lazy = false,
  selection,
  film,
  collection,
}: {
  lazy?: boolean
  selection: Selection
  film?: Film
  collection?: Collection
}) {
  const directors = film?.crew.filter((c) => c.role === 'Director').map((c) => c.name)
  return (
    <>
      {collection && film?.backdrop ? (
        <Artwork
          wide
          eager={!lazy}
          film={{ ...film, poster: film.backdrop }}
          collection={collection}
        />
      ) : !film || !collection ? (
        <div className="film-scene missing-scene" aria-hidden="true" />
      ) : null}
      <div className="film-intro">
        <div>
          {collection && film ? (
            <Artwork eager={!lazy} film={film} collection={collection} />
          ) : (
            <div className="film-art">
              <span className="missing" aria-hidden="true">
                ✦
              </span>
            </div>
          )}
        </div>
        <div>
          <Label>
            {selection.film.premiere && selection.film.premiere + ' premiere · '}
            {film?.year ?? selection.film.year}
            {selection.film.premiere && ' release'}
            {directors?.length ? ' · Directed by ' + directors.join(', ') : ''}
          </Label>
          <h2>{film?.title ?? selection.film.title}</h2>
          <p className="synopsis">{selection.note}</p>
          <div className="film-actions">
            <Link to={'/films/' + selection.film.id} className="visit">
              View film <ArrowRight size={18} />
            </Link>
            {collection && film && <Save film={film} collection={collection} full />}
          </div>
        </div>
      </div>
    </>
  )
}
