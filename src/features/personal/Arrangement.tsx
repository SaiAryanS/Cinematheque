import { useState } from 'react'
import { localId, type Collection } from './store'
import { groups, record, without, type Catalogue, type Item, type Update } from './curation'
import { Poster } from './Picture'

export function Arrangement({
  c,
  catalogue,
  update,
}: {
  c: Collection
  catalogue: Catalogue
  update: Update
}) {
  const [editing, edit] = useState('')
  const chapters = c.chapters ?? []
  const sections = groups(c)
  const entries = sections.flatMap((s) => s.items)
  const current = c.items.find((i) => i.film === editing)
  function patch(item: Item, delta: Partial<Item>) {
    update({ items: c.items.map((i) => (i === item ? { ...i, ...delta } : i)) })
  }
  function reorder(item: Item, target: Item) {
    if (item === target) return
    const next = entries.filter((i) => i !== item)
    next.splice(entries.indexOf(target), 0, { ...item, chapter: target.chapter })
    update({ items: next })
  }
  function assign(item: Item, chapter?: string) {
    update({
      items: [...c.items.filter((i) => i !== item), { ...item, chapter }],
      opener: c.opener === item.film ? undefined : c.opener,
      finale: c.finale === item.film ? undefined : c.finale,
    })
  }
  function pinned(film: string) {
    return c.opener === film || c.finale === film
  }
  function role(key: 'featured' | 'opener' | 'finale', value: string) {
    const delta: Partial<Collection> = { [key]: value || undefined }
    if (key === 'opener' && value === c.finale) delta.finale = undefined
    if (key === 'finale' && value === c.opener) delta.opener = undefined
    update(delta)
  }
  return (
    <>
      <details>
        <summary>Chapters · {chapters.length}</summary>
        {chapters.map((ch, index) => {
          function move(by: number) {
            const next = [...chapters]
            next.splice(index, 1)
            next.splice(index + by, 0, ch)
            update({ chapters: next })
          }
          function remove(keep: boolean) {
            if (
              !confirm(
                keep
                  ? 'Delete this chapter and keep its films unassigned?'
                  : 'Delete this chapter and remove its films and notes from this exhibition?',
              )
            )
              return
            const keys = new Set(
              c.items.filter((i) => i.chapter === ch.key && !pinned(i.film)).map((i) => i.film),
            )
            const delta = keep ? {} : without(c, keys)
            update({
              ...delta,
              chapters: chapters.filter((v) => v !== ch),
              items: (delta.items ?? c.items).map((i) =>
                i.chapter === ch.key ? { ...i, chapter: undefined } : i,
              ),
            })
          }
          return (
            <fieldset key={ch.key}>
              <legend>Chapter {index + 1}</legend>
              {(['title', 'subtitle', 'intro'] as const).map((k) => (
                <label key={k}>
                  {k === 'intro' ? 'Introduction' : k === 'title' ? 'Title' : 'Subtitle'}
                  <textarea
                    rows={k === 'intro' ? 4 : 1}
                    maxLength={k === 'intro' ? 1800 : 160}
                    value={ch[k]}
                    onChange={(e) =>
                      update({
                        chapters: chapters.map((v) =>
                          v === ch ? { ...v, [k]: e.target.value } : v,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <div className="cur-actions">
                <button disabled={!index} onClick={() => move(-1)}>
                  ↑ Earlier
                </button>
                <button disabled={index === chapters.length - 1} onClick={() => move(1)}>
                  ↓ Later
                </button>
                <button onClick={() => remove(true)}>Delete · keep films</button>
                <button onClick={() => remove(false)}>Delete with films</button>
              </div>
            </fieldset>
          )
        })}
        <button
          onClick={() =>
            update({
              chapters: [...chapters, { key: localId(), title: '', subtitle: '', intro: '' }],
            })
          }
        >
          + Add chapter
        </button>
      </details>
      {!c.items.length ? (
        <p>Choose films in Film selection to begin arranging.</p>
      ) : (
        <>
          <details>
            <summary>Centrepiece, opening and closing films</summary>
            <p>
              The opening and closing films sit outside the chapters. Clear the role to return a
              film to its previous place.
            </p>
            {(['featured', 'opener', 'finale'] as const).map((key, i) => (
              <label key={key}>
                {['Centrepiece', 'Opening film', 'Closing film'][i]}
                <select value={c[key] ?? ''} onChange={(e) => role(key, e.target.value)}>
                  <option value="">None</option>
                  {entries.map((item, j) => (
                    <option key={j} value={item.film}>
                      {record(catalogue, item.film).title}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </details>
          <p>Drag films into order or use the arrow buttons. Choose a film to write its note.</p>
          {sections.map((s) =>
            s.items.length ? (
              <div key={s.chapter?.key ?? s.title}>
                <h3>{s.title}</h3>
                {s.items.map((item, j) => {
                  const { film, title, info } = record(catalogue, item.film)
                  const fixed = pinned(item.film)
                  return (
                    <div
                      key={item.film}
                      className="cur-entry"
                      draggable={!fixed && current !== item}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-cinema', item.film)
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      onDragOver={(e) => {
                        if (!fixed && e.dataTransfer.types.includes('application/x-cinema'))
                          e.preventDefault()
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        const from = c.items.find(
                          (v) => v.film === e.dataTransfer.getData('application/x-cinema'),
                        )
                        if (!fixed && from && !pinned(from.film)) reorder(from, item)
                      }}
                    >
                      <button
                        className="cur-result"
                        aria-expanded={current === item}
                        onClick={() => edit(current === item ? '' : item.film)}
                      >
                        {film ? <Poster film={film} m={info} list /> : <i>✦</i>}
                        <span>
                          {title}
                          {c.featured === item.film && <small>Centrepiece</small>}
                        </span>
                        <small>{current === item ? 'Close' : 'Note +'}</small>
                      </button>
                      <div className="cur-actions">
                        {!fixed && (
                          <>
                            <button
                              aria-label={'Move ' + title + ' up'}
                              disabled={!j}
                              onClick={() => reorder(item, s.items[j - 1]!)}
                            >
                              ↑
                            </button>
                            <button
                              aria-label={'Move ' + title + ' down'}
                              disabled={j === s.items.length - 1}
                              onClick={() => reorder(item, s.items[j + 1]!)}
                            >
                              ↓
                            </button>
                          </>
                        )}
                        {(!!chapters.length || fixed) && (
                          <select
                            aria-label={'Place ' + title}
                            value={fixed ? 'pinned' : (item.chapter ?? '')}
                            onChange={(e) => assign(item, e.target.value || undefined)}
                          >
                            {fixed && (
                              <option disabled value="pinned">
                                {s.title}
                              </option>
                            )}
                            <option value="">Unassigned</option>
                            {chapters.map((ch, i) => (
                              <option key={ch.key} value={ch.key}>
                                {ch.title || 'Chapter ' + (i + 1)}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          onClick={() => {
                            if (confirm('Remove ' + title + ' and its note from this exhibition?'))
                              update(without(c, new Set([item.film])))
                          }}
                        >
                          Remove
                        </button>
                      </div>
                      {current === item && (
                        <fieldset>
                          <legend>Curatorial note</legend>
                          {(['heading', 'note', 'reason', 'reflection'] as const).map((k, i) => (
                            <label key={k}>
                              {
                                [
                                  'Editorial heading',
                                  'Interpretation',
                                  'Why this film belongs',
                                  'Personal reflection',
                                ][i]
                              }
                              <textarea
                                rows={i === 0 ? 1 : 4}
                                maxLength={i === 0 ? 160 : i === 3 ? 800 : undefined}
                                value={item[k] ?? ''}
                                onChange={(e) => patch(item, { [k]: e.target.value })}
                              />
                            </label>
                          ))}
                        </fieldset>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : null,
          )}
        </>
      )}
    </>
  )
}
