import { bindEffects, useEffects } from '../shared/motion/useReducedMotion'
import { project } from '../shared/motion/atmosphere'
import '../shared/motion/atmosphere.css'
import { Lobby, Gallery } from '../features/museum/Museum'
import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { Link, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { Entrance } from '../features/entrance/Entrance'
import { Label, Wordmark } from '../shared/ui/Primitives'
import { useMuseum } from '../state/museum'
import { Panel } from './Panel'
import { atlasPath, archivePath, directorPath, studioPath, theatrePath } from './routes'

const ExhibitionPage = lazy(() => import('../features/museum/exhibitions/ExhibitionPage'))
const Personal = lazy(() => import('../features/personal/Archive'))
const Moodboards = lazy(() => import('../features/moodboards/Studio'))
const Theatre = lazy(() => import('../features/theatre/Theatre'))
const Colour = lazy(() => import('../features/colour/Colour'))
const Constellations = lazy(() => import('../features/discovery/Constellations'))
const Discovery = lazy(() => import('../features/discovery/Discovery'))
const Atlas = lazy(() => import('../features/atlas/Atlas'))
const Timeline = lazy(() => import('../features/timeline/Timeline'))
const Directors = lazy(() => import('../features/directors/Directors'))
const Archive = lazy(() => import('../features/films/Archive'))
const Showcase = import.meta.env.DEV
  ? lazy(() => import('../features/design-system/Showcase'))
  : null

function Notice({ title }: { title?: string }) {
  return (
    <section className="notice">
      <title>{(title ?? 'Page not found') + ' — Cinematheque'}</title>
      <Label>{title ? 'Planned room · In development' : 'Error 404'}</Label>
      <h1 className="heading">{title ?? 'Page not found'}</h1>
      <Link to="/" className="text-link">
        Return to the entrance
      </Link>
    </section>
  )
}

export function App() {
  const open = useMuseum((s) => s.open)
  const { pathname, hash, key } = useLocation()
  const mode = useNavigationType()
  useLayoutEffect(bindEffects, [])
  const shutter = useRef<HTMLDivElement>(null)
  const previous = useRef('')
  const main = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const overlay = shutter.current
    const gallery = previous.current === '/lobby' && pathname === '/lobby' && hash === '#gallery'
    if (
      overlay &&
      mode === 'PUSH' &&
      !document.hidden &&
      useEffects.getState().effective !== 'minimal' &&
      (gallery || (!hash && project(previous.current, pathname)))
    ) {
      overlay.classList.add('shutter')
    }
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        previous.current = pathname
        target.focus({ preventScroll: true })
        target.scrollIntoView()
        return
      }
    }
    if (previous.current === pathname && (mode === 'POP' || pathname === '/films')) return
    const initial = !previous.current
    previous.current = pathname
    useMuseum.getState().close()
    if (initial) return
    main.current?.focus({ preventScroll: true })
    if (mode !== 'POP') window.scrollTo(0, 0)
  }, [pathname, hash, mode, key])
  return (
    <div className="shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="masthead">
        <Link to="/" aria-label="Cinematheque home">
          <Wordmark />
        </Link>
        <span className="motto">
          <Label>The Art of Storytelling</Label>
        </span>
        <nav className="nav" aria-label="Main">
          <button type="button" onClick={() => open('about')} aria-haspopup="dialog">
            About
          </button>
          <button
            type="button"
            className="menu"
            onClick={() => open('guide')}
            aria-haspopup="dialog"
          >
            Menu
            <span aria-hidden="true" />
          </button>
        </nav>
      </header>
      <main id="main" tabIndex={-1} ref={main}>
        <div className="page" key={pathname}>
          <Routes>
            <Route path="/" element={<Entrance />} />
            <Route
              path="/timeline"
              element={
                <Suspense fallback={<p role="status">Opening Cinema Through Time…</p>}>
                  <Timeline />
                </Suspense>
              }
            />
            <Route
              path={atlasPath}
              element={
                <Suspense fallback={<p role="status">Opening the Atlas…</p>}>
                  <Atlas />
                </Suspense>
              }
            />
            <Route
              path="/archive/:section?"
              element={
                <Suspense fallback={<p role="status">Opening personal archive…</p>}>
                  <Personal />
                </Suspense>
              }
            />
            <Route
              path="/colour/moodboards"
              element={
                <Suspense fallback={<p role="status">Opening Cinematic Moodboards…</p>}>
                  <Moodboards />
                </Suspense>
              }
            />
            <Route
              path={theatrePath}
              element={
                <Suspense fallback={<p role="status">Opening the theatre…</p>}>
                  <Theatre />
                </Suspense>
              }
            />
            <Route
              path="/colour"
              element={
                <Suspense fallback={<p role="status">Opening The Colour of Cinema…</p>}>
                  <Colour />
                </Suspense>
              }
            />
            <Route
              path="/discover/constellations"
              element={
                <Suspense fallback={<p role="status">Opening the constellation…</p>}>
                  <Constellations />
                </Suspense>
              }
            />
            <Route
              path="/discover"
              element={
                <Suspense fallback={<p role="status">Opening the Discovery Room…</p>}>
                  <Discovery />
                </Suspense>
              }
            />
            <Route path="/lobby" element={<Lobby />} />
            <Route path="/exhibitions" element={<Gallery />} />
            <Route
              path="/exhibitions/:slug"
              element={
                <Suspense fallback={<p role="status">Opening exhibition…</p>}>
                  <ExhibitionPage />
                </Suspense>
              }
            />
            <Route
              path={archivePath}
              element={
                <Suspense fallback={<p role="status">Opening the archive…</p>}>
                  <Archive />
                </Suspense>
              }
            />
            <Route
              path={directorPath}
              element={
                <Suspense fallback={<p role="status">Opening the Director’s Room…</p>}>
                  <Directors />
                </Suspense>
              }
            />
            <Route
              path={studioPath}
              element={
                <Suspense fallback={<p role="status">Opening the Creative Studio…</p>}>
                  <Moodboards key="studio" creative />
                </Suspense>
              }
            />
            {Showcase && (
              <Route
                path="/design-system"
                element={
                  <Suspense fallback={<p role="status">Loading specimens…</p>}>
                    <Showcase />
                  </Suspense>
                }
              />
            )}
            <Route path="*" element={<Notice />} />
          </Routes>
        </div>
      </main>
      <footer>
        <span>© 2026 Cinematheque</span>
        <span className="ornament" aria-hidden="true">
          ✦
        </span>
        <button type="button" aria-haspopup="dialog" onClick={() => open('credits')}>
          Credits <ArrowUpRight aria-hidden="true" size={15} strokeWidth={1.5} />
        </button>
      </footer>
      <div
        key={key}
        ref={shutter}
        aria-hidden="true"
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.classList.remove('shutter')
        }}
      />
      <Panel />
    </div>
  )
}
