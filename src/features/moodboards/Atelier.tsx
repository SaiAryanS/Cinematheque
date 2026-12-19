import { observeFrame } from '../../shared/motion/atmosphere'
import { useState } from 'react'
import { get } from '../../data/films'
import type { Film, Profile, Status, Summary } from '../../types/films'
import { Label } from '../../shared/ui/Primitives'
import { Attribution } from '../../shared/ui/Attribution'
import { library } from '../colour/library'
import { hex } from '../colour/palette'
import { imageBase } from '../films/imageSources'
import { store } from './storage'
import { image, text, type Board, type Item } from './board'
import { convert, example, formats, project, starter, styles, type Format } from './creative'

export async function launch(params: URLSearchParams, signal: AbortSignal) {
  const palette = params.get('palette')
  if (palette) {
    const p = (await library()).find((v) => v.key === palette)
    if (!p) throw Error('This palette is unavailable in this browser.')
    return project(
      'Colour Composition',
      [
        { kind: 'Palette', values: p.colours.map((c) => hex(c.rgb)), reference: p.key },
        text('Title', p.name),
      ],
      p.name,
    )
  }
  const board = params.get('board')
  if (board) {
    const b = (await store()).find((v) => v.key === board)
    if (!b) throw Error('This moodboard is unavailable in this browser.')
    return convert(b, 'Film Tribute')
  }
  const { mode } = await get<Status>('status', signal)
  function photo(f: Summary & Pick<Film, 'backdrop'>): Item {
    const path = f.backdrop?.path ?? f.poster?.path
    if (!path)
      throw Error(
        'No artwork available for ' + f.title + '. Open an empty project to use a local image.',
      )
    return image({
      mode,
      film: { id: f.id, title: f.title, year: f.year },
      kind: f.backdrop ? 'backdrop' : 'poster',
      path,
    })
  }
  const director = params.get('director')
  if (director && /^[1-9]\d{0,9}$/.test(director)) {
    const p = await get<Profile>('people/' + director, signal)
    const b = project(
      'Director Tribute',
      [
        text('Title', p.name),
        ...p.films
          .filter((f) => f.backdrop || f.poster)
          .slice(0, 3)
          .map(photo),
      ],
      p.name,
    )
    b.art!.director = p.id
    return b
  }
  const pair = params.get('pair')
  const ids = (pair ?? params.get('film') ?? '').split(',')
  if (ids.length !== (pair ? 2 : 1) || ids.some((id) => !/^[1-9]\d{0,9}$/.test(id)))
    throw Error('Invalid film selection.')
  const films = await Promise.all(ids.map((id) => get<Film>('films/' + id, signal)))
  const title = films.map((f) => f.title).join(' × ')
  return project(
    pair ? 'Double Feature Poster' : 'Alternative Movie Poster',
    [...films.map(photo), text('Title', title)],
    title,
  )
}

export function Atelier({ show }: { show: (b: Board) => void }) {
  const [format, choose] = useState<Format>('Cinematic Wallpaper')
  return (
    <>
      <header ref={observeFrame} data-editorial="">
        <h1>
          Cinema, <em>Reimagined.</em>
        </h1>
        <div>
          <p>Turn the films you love into something of your own.</p>
          <div className="mb-tools">
            <select
              aria-label="Empty composition format"
              value={format}
              onChange={(e) => choose(e.target.value as Format)}
            >
              {formats.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <button onClick={() => show(project(format))}>Start empty ↗</button>
            <a href="#saved-boards">Saved projects ↓</a>
          </div>
        </div>
      </header>
      <Label>Eight formats · Choose a template to edit</Label>
      <div className="mb-templates mb-creations">
        {formats.map((f, i) => (
          <button key={f} onClick={() => show(starter(i))}>
            <div className="mb-cover" ref={observeFrame} data-gallery="">
              {example(i).map((v, j) => {
                if (v.kind !== 'Image') return null
                const base = imageBase(v.source.path)
                return base ? (
                  <img
                    key={j}
                    loading="lazy"
                    alt=""
                    src={base + (v.source.kind === 'poster' ? 'w342' : 'w780') + v.source.path}
                    onError={(e) => {
                      e.currentTarget.hidden = true
                    }}
                  />
                ) : null
              })}
            </div>
            <Label>
              0{i + 1} · {styles[i]}
            </Label>
            <strong>{f} ↗</strong>
          </button>
        ))}
      </div>
      <Attribution />
    </>
  )
}
