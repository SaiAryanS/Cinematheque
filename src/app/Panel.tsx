import { Attribution } from '../shared/ui/Attribution'
import { useLayoutEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { X, ArrowUpRight } from 'lucide-react'
import { useMuseum } from '../state/museum'
import { rooms } from './routes'
import { Label } from '../shared/ui/Primitives'

const titles = { guide: 'Museum guide', about: 'About Cinematheque', credits: 'Credits' }

export function Panel() {
  const { pathname, hash } = useLocation()
  const dialog = useRef<HTMLDialogElement>(null)
  const { panel, close } = useMuseum()
  useLayoutEffect(() => {
    const node = dialog.current
    if (!node || !panel) return
    const opener = document.activeElement
    node.showModal()
    return () => {
      node.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [panel])
  if (!panel) return null
  return (
    <dialog
      ref={dialog}
      aria-labelledby="panel-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="panel">
        <div className="flex items-center justify-between">
          <Label>Cinematheque</Label>
          <button className="circle" type="button" aria-label="Close" onClick={close}>
            <X aria-hidden="true" size={20} />
          </button>
        </div>
        <h2 className="heading" id="panel-title">
          {titles[panel]}
        </h2>
        {panel === 'guide' && (
          <nav aria-label="Museum rooms">
            {[
              ['/', 'Museum entrance'],
              ['/lobby', 'Grand Lobby'],
              ['/exhibitions', 'Featured exhibitions'],
              ['/films', 'The Film Archive'],
              ['/directors', 'The Director’s Room'],
              ['/timeline', 'Cinema Through Time'],
              ['/atlas', 'The Cinematic Atlas'],
              ['/archive', 'Personal Archive'],
              ['/lobby#directory', 'Museum directory'],
            ].map(([path, name]) => (
              <Link
                key={path}
                className="room"
                to={path!}
                onClick={close}
                aria-current={
                  pathname + hash === path ||
                  (path === '/atlas' &&
                    (pathname === '/atlas' || pathname.startsWith('/atlas/'))) ||
                  (path === '/timeline' && pathname === path) ||
                  (path === '/directors' && pathname.startsWith('/directors/')) ||
                  (path === '/films' && pathname.startsWith('/films/')) ||
                  (path === '/exhibitions' &&
                    (pathname.startsWith('/exhibitions') || hash === '#gallery'))
                    ? 'page'
                    : undefined
                }
              >
                {name}
                <ArrowUpRight aria-hidden="true" size={18} />
              </Link>
            ))}
            <p className="my-5">
              <Label>Planned rooms · In development</Label>
            </p>
            <div className="grid gap-x-6 sm:grid-cols-2">
              {rooms.map((room) => (
                <Link className="room" key={room.path} to={room.path} onClick={close}>
                  {room.title}
                  <ArrowUpRight aria-hidden="true" size={16} />
                </Link>
              ))}
            </div>
          </nav>
        )}
        {panel === 'about' && (
          <div className="prose">
            <p>Cinematheque is an independent digital museum about how films tell stories.</p>
            <p>
              Our first three frames follow a beam of light, from the face of a spectator to the
              projection booth and back to the screen. Use the arrows at the entrance to look
              through them at your own pace.
            </p>
          </div>
        )}
        {panel === 'credits' && (
          <div className="prose">
            <Attribution credits />
            <Label>Entrance and exhibition studies</Label>
            <p>
              <em>The Spectator</em>, <em>The Projectionist</em>, <em>The Auditorium</em> and the
              three exhibition studies are original AI-generated images created for Cinematheque
              with OpenAI ImageGen.
            </p>
            <Label>Typefaces · SIL Open Font License</Label>
            <ul>
              {[
                ['Cormorant Garamond', 'cormorant-garamond'],
                ['Inter', 'inter'],
                ['IBM Plex Mono', 'ibm-plex-mono'],
              ].map(([name, id]) => (
                <li key={id}>
                  <a className="text-link" href={`/fonts/${id}-OFL.txt`}>
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </dialog>
  )
}
