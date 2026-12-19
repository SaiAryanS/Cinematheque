import { useState } from 'react'
import { useRequest } from '../../data/films'
import type { Film, People, Profile, Status } from '../../types/films'
import { useRecords } from '../personal/store'
import { image, text, sizes, type Item, type Board } from './board'
import {
  templates,
  treatment,
  defaults,
  formats,
  type Art,
  type Format,
  type Treatment,
} from './creative'

export function Controls({
  board,
  art,
  edit,
  working,
  copy,
}: {
  board: Board
  art: Art
  edit: (v: Partial<Board>) => void
  working: string
  copy: (format: Format) => void
}) {
  const [to, change] = useState<Format>(art.format)
  const update = (patch: Partial<Art>) => edit({ art: { ...art, ...patch } })
  return (
    <>
      <details open>
        <summary>{art.format}</summary>
        <label>
          Treatment
          <select
            value={art.treatment}
            onChange={(e) => {
              const t = e.target.value as Treatment
              const { effects, border, ...style } = treatment(t)
              edit({ ...style, art: { ...art, treatment: t, effects, border } })
            }}
          >
            {templates.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Resolution
          <select
            value={board.format}
            onChange={(e) => edit({ format: e.target.value as Board['format'] })}
          >
            {Object.entries(sizes).map(([n, d]) => (
              <option key={n} value={n}>
                {n === 'Landscape' ? 'Full HD' : n}
                {n !== 'Custom' && ' · ' + d.join(' × ')}
              </option>
            ))}
          </select>
        </label>
        {board.format === 'Custom' && (
          <form
            key={art.custom.join('x')}
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              const w = Number(data.get('width')),
                h = Number(data.get('height'))
              if (w * h > 9000000) {
                window.alert('Choose at most nine million pixels.')
                return
              }
              update({ custom: [w, h] })
            }}
          >
            <label>
              Width
              <input
                name="width"
                type="number"
                required
                min={384}
                max={4096}
                defaultValue={art.custom[0]}
              />
            </label>
            <label>
              Height
              <input
                name="height"
                type="number"
                required
                min={384}
                max={4096}
                defaultValue={art.custom[1]}
              />
            </label>
            <button>Apply</button>
          </form>
        )}
        {art.format === 'Cinematic Wallpaper' && (
          <>
            <button onClick={() => edit({ margin: board.margin ? 0 : 55 })}>
              {board.margin ? 'Full bleed' : 'Frame image'}
            </button>
            <label>
              <input
                type="checkbox"
                checked={art.shade}
                onChange={(e) => update({ shade: e.target.checked })}
              />{' '}
              Darken icon area
            </label>
          </>
        )}
        {(art.format === 'Film Strip' || art.treatment === 'Analogue film') && (
          <label>
            <input
              type="checkbox"
              checked={art.vertical}
              onChange={(e) => update({ vertical: e.target.checked })}
            />{' '}
            Vertical strip
          </label>
        )}
        {art.format === 'Personal Top Four' && (
          <label>
            <input
              type="checkbox"
              checked={art.ranking}
              onChange={(e) => update({ ranking: e.target.checked })}
            />{' '}
            Show ranks
          </label>
        )}
        <label>
          <input
            type="checkbox"
            checked={art.minimal}
            onChange={(e) => update({ minimal: e.target.checked })}
          />{' '}
          Text-free mode
        </label>
        <label>
          Border · {art.border}
          <input
            type="range"
            min="0"
            max="24"
            value={art.border}
            onChange={(e) => update({ border: +e.target.value })}
          />
        </label>
        <label>
          Border and caption ink
          <input type="color" value={art.ink} onChange={(e) => update({ ink: e.target.value })} />
        </label>
        <button onClick={() => update({ ink: working })}>Use {working} as ink</button>
      </details>
      <details>
        <summary>Image treatment</summary>
        {Object.entries(art.effects).map(([name, n]) => {
          const k = name as keyof typeof defaults
          const adjust = (value: number) => update({ effects: { ...art.effects, [k]: value } })
          return (
            <div className="mb-adjust" key={name}>
              <label>
                {name === 'Temperature'
                  ? 'Cool / warm'
                  : name === 'Monochrome'
                    ? 'Black and white'
                    : name}{' '}
                · {n}
                <input
                  type="range"
                  min={k === 'Temperature' ? -100 : 0}
                  max={defaults[k] === 100 ? 200 : 100}
                  value={n}
                  onChange={(e) => adjust(+e.target.value)}
                />
              </label>
              <button aria-label={'Reset ' + name} onClick={() => adjust(defaults[k])}>
                Reset
              </button>
            </div>
          )
        })}
        {(['from', 'to'] as const).map((k) => (
          <div key={k}>
            <label>
              Gradient {k}
              <input
                type="color"
                value={art[k]}
                onChange={(e) => update({ [k]: e.target.value })}
              />
            </label>
            <button
              onClick={() =>
                update({
                  [k]: working,
                  effects: { ...art.effects, Gradient: art.effects.Gradient || 40 },
                })
              }
            >
              Use {working}
            </button>
          </div>
        ))}
        <button onClick={() => update({ effects: { ...defaults } })}>Clear adjustments</button>
      </details>
      <details>
        <summary>Make a separate copy</summary>
        <select
          aria-label="New creation format"
          value={to}
          onChange={(e) => change(e.target.value as Format)}
        >
          {formats.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <button onClick={() => copy(to)}>Save as new project ↗</button>
      </details>
    </>
  )
}
type Photo = Extract<Item, { kind: 'Image' }>
export function Credits({ item, set }: { item: Photo; set: (v: Item) => void }) {
  const film = item.source.film
  const response = useRequest<Film>(film ? 'films/' + film.id : null)
  const { rows } = useRecords(item.source.mode)
  const personal = rows.find((r) => r.kind === 'film' && r.tmdb === film?.id && r.rating)
  const f = response.data
  const fields = {
    'Original title': f?.original,
    Director: f?.crew
      .filter((v) => v.role === 'Director')
      .map((v) => v.name)
      .join(', '),
    Runtime: f?.runtime ? f.runtime + ' min' : null,
    Country: f?.countries.map((c) => c.name).join(', '),
    Language:
      f?.language && /^[a-z]{2,3}$/i.test(f.language)
        ? new Intl.DisplayNames(['en'], { type: 'language' }).of(f.language)
        : null,
    'My rating': personal?.kind === 'film' ? personal.rating + ' / 5' : null,
  }
  return (
    <>
      <label>
        Opacity · {item.opacity ?? 100}
        <input
          type="range"
          min="0"
          max="100"
          value={item.opacity ?? 100}
          onChange={(e) => set({ ...item, opacity: +e.target.value })}
        />
      </label>
      <button onClick={() => set({ ...item, opacity: 100, x: 50, y: 50, zoom: 100 })}>
        Reset image
      </button>
      <details>
        <summary>Credits & caption</summary>
        {film && (
          <>
            <label>
              <input
                type="checkbox"
                checked={item.title !== false}
                onChange={(e) => set({ ...item, title: e.target.checked })}
              />{' '}
              Film title
            </label>
            <label>
              <input
                type="checkbox"
                checked={item.year !== false}
                onChange={(e) => set({ ...item, year: e.target.checked })}
              />{' '}
              Release year
            </label>
            {response.error && <p>Additional film credits unavailable.</p>}
            {Object.entries(fields).map(
              ([name, value]) =>
                (value || item.credits?.[name]) && (
                  <label key={name}>
                    <input
                      type="checkbox"
                      checked={!!item.credits?.[name]}
                      onChange={(e) =>
                        set({
                          ...item,
                          caption: true,
                          credits: {
                            ...item.credits,
                            [name]: e.target.checked ? (value ?? '') : '',
                          },
                        })
                      }
                    />
                    {name} · {value || item.credits?.[name]}
                  </label>
                ),
            )}
          </>
        )}
        <label>
          Personal caption
          <input
            maxLength={140}
            value={item.custom ?? ''}
            onChange={(e) => set({ ...item, caption: true, custom: e.target.value })}
          />
        </label>
      </details>
    </>
  )
}
export function DirectorFilms({
  id,
  add,
  identify,
}: {
  id?: number
  add: (item: Item) => void
  identify: (id: number) => void
}) {
  const [query, search] = useState('')
  const status = useRequest<Status>('status')
  const people = useRequest<People>(query ? 'people?query=' + encodeURIComponent(query) : null)
  const profile = useRequest<Profile>(id ? 'people/' + id : null)
  const person = profile.data
  return (
    <details open>
      <summary>Director’s filmography</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          search(String(new FormData(e.currentTarget).get('person')).trim())
        }}
      >
        <input name="person" placeholder="Director" aria-label="Director" maxLength={100} />
        <button>Find</button>
      </form>
      {people.data?.results.map((v) => (
        <button
          key={v.id}
          onClick={() => {
            identify(v.id)
            search('')
          }}
        >
          {v.name}
        </button>
      ))}
      {(people.error || profile.error) && <p>Filmography unavailable.</p>}
      {person && (
        <>
          <button onClick={() => add(text('Title', person.name))}>Add {person.name}</button>
          <div className="mb-search">
            {person.films.map((f) => (
              <button
                key={f.id}
                disabled={!status.data || !(f.backdrop || f.poster)}
                onClick={() =>
                  add(
                    image({
                      mode: status.data!.mode,
                      path: (f.backdrop ?? f.poster)!.path,
                      kind: f.backdrop ? 'backdrop' : 'poster',
                      film: { id: f.id, title: f.title, year: f.year },
                    }),
                  )
                }
              >
                {f.title} · {f.year}
              </button>
            ))}
          </div>
        </>
      )}
    </details>
  )
}
