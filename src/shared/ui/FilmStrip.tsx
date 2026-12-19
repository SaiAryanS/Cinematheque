import { useRef, useState } from 'react'
import { stepStrip } from '../motion/atmosphere'

type Still = { title: string; year: string | number; path?: string | null; note?: string }
const base = 'https://image.tmdb.org/t/p/'
const number = (i: number) => String(i + 1).padStart(2, '0')
export function FilmStrip({
  items,
  live,
  atlas = false,
}: {
  items: Still[]
  live: boolean
  atlas?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const [index, select] = useState(0)
  const [captions, toggle] = useState(true)
  const [visited, mark] = useState(false)
  const [open, display] = useState(false)
  const [failed, fail] = useState('')
  const current = items[index]!
  function expand(i: number) {
    select(i)
    mark(true)
    display(true)
    dialog.current?.showModal()
  }
  function step(by: number) {
    select((i) => (i + by + items.length) % items.length)
  }
  return (
    <>
      <div
        ref={strip}
        className={atlas ? 'atlas-strip' : 'time-strip'}
        data-reveal-image=""
        data-strip=""
        role="group"
        aria-label="Opening stills"
        onKeyDown={stepStrip}
      >
        {items.map(({ title, year, path, note }, i) => (
          <figure
            key={title}
            tabIndex={0}
            role="button"
            aria-haspopup="dialog"
            aria-label={'Expand still ' + (i + 1) + ' · ' + title + ' ' + year}
            data-selected={visited && i === index}
            onFocus={() => {
              if (open) return
              mark(true)
              select(i)
            }}
            onClick={() => expand(i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                expand(i)
              }
            }}
          >
            {live && path && (
              <img
                alt=""
                src={base + 'w780' + path}
                srcSet={
                  atlas
                    ? [300, 780, 1280].map((w) => base + 'w' + w + path + ' ' + w + 'w').join(',')
                    : undefined
                }
                sizes={atlas ? '(max-width:680px) 33vw, 35vw' : undefined}
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            )}
            {live && path && (
              <span className="still-number" aria-hidden="true">
                {number(i)}
              </span>
            )}
            <figcaption className={atlas ? undefined : 'label'}>
              {atlas ? (
                title + ' · ' + year
              ) : (
                <>
                  {year}
                  <span> · {title}</span>
                </>
              )}
              {live && note && <small className="block">{note}</small>}
            </figcaption>
          </figure>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="still-room"
        aria-label="Selected film stills"
        onClose={() => {
          display(false)
          const node = strip.current?.querySelectorAll('figure')[index]
          node?.focus({ preventScroll: true })
          node?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }}
        onKeyDown={(e) => {
          if (
            !e.altKey &&
            !e.metaKey &&
            !e.ctrlKey &&
            (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
          ) {
            e.preventDefault()
            step(e.key === 'ArrowRight' ? 1 : -1)
          }
        }}
      >
        <div>
          <span>
            Separate film studies · {number(index)} / {number(items.length - 1)}
          </span>
          <button onClick={() => dialog.current?.close()}>Return to gallery ×</button>
        </div>
        {open && (
          <figure key={current.title} data-dissolve="">
            {live && current.path && failed !== current.title ? (
              <img
                src={base + 'w1280' + current.path}
                alt={'Artwork from ' + current.title}
                onError={(e) => {
                  const img = e.currentTarget
                  if (img.src === base + 'w1280' + current.path)
                    img.src = base + 'w780' + current.path
                  else fail(current.title)
                }}
              />
            ) : (
              <p>Still unavailable</p>
            )}
          </figure>
        )}
        <div>
          <button onClick={() => step(-1)}>← Previous</button>
          <span aria-live="polite">
            {captions &&
              [current.title, current.year, live && current.note].filter(Boolean).join(' · ')}
          </span>
          <button onClick={() => step(1)}>Next →</button>
          <button aria-pressed={captions} onClick={() => toggle(!captions)}>
            Captions
          </button>
        </div>
      </dialog>
    </>
  )
}
