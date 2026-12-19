import { afterImport, stop } from './queue'
import { useState, type ReactNode } from 'react'
import type { Mode } from '../../types/films'
import { localId, backup, recovery, change, type Row } from './store'
import { ingest, type Source } from './importer'
import { download } from './download'
function summary(result: ReturnType<typeof ingest>) {
  return Object.entries(result)
    .map(([label, n]) => n + ' ' + label)
    .join(' · ')
}
function clearLegacy(mode: Mode) {
  localStorage.removeItem('cinematheque.watchlist.v1.' + mode)
  for (const k of Object.keys(sessionStorage))
    if (k.startsWith('cinematheque.pending.' + mode + '.')) sessionStorage.removeItem(k)
}
export function Transfer({
  rows,
  mode,
  children,
}: {
  rows: Row[]
  mode: Mode
  children: ReactNode
}) {
  const preference = 'cinematheque.auto-enrichment.' + mode
  const [automatic, toggle] = useState(() => {
    try {
      return localStorage.getItem(preference) !== 'off'
    } catch {
      return true
    }
  })
  const [files, set] = useState<Source[]>([]),
    [preview, show] = useState(''),
    [message, say] = useState(''),
    [restore, load] = useState<Row[] | null>(null),
    [busy, work] = useState(false)
  async function select(input: File[]) {
    work(true)
    set([])
    show('')
    try {
      const sources = []
      for (const f of input) {
        if (!f.name.toLowerCase().endsWith('.csv')) continue
        sources.push({ path: f.webkitRelativePath || f.name, text: await f.text() })
      }
      set(sources)
      show(summary(ingest(sources, new Map(rows.map((r) => [r.key, r])))))
      say('Review the preview before importing.')
    } catch {
      say('Could not read those files. Select them again.')
    } finally {
      work(false)
    }
  }
  async function run(task: () => Promise<void>) {
    work(true)
    try {
      await task()
    } catch {
      say('Could not complete this operation. Your previous archive is preserved.')
    } finally {
      work(false)
    }
  }
  const history = rows
    .filter((r) => r.kind === 'import')
    .sort((a, b) => b.updated - a.updated)
    .slice(0, 10)
  return (
    <>
      <section>
        <h2>Letterboxd import</h2>
        <div>
          <p>
            Choose an extracted export folder or individual CSV files. Review the record counts
            before confirming.
          </p>
          <fieldset
            disabled={busy}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              if (!busy) void select([...e.dataTransfer.files])
            }}
          >
            <legend>Import or drop CSV files</legend>
            <label>
              <input
                type="checkbox"
                checked={automatic}
                onChange={(e) => {
                  const enabled = e.target.checked
                  toggle(enabled)
                  try {
                    localStorage.setItem(preference, enabled ? 'on' : 'off')
                  } catch {
                    say('This preference applies to this visit only.')
                  }
                }}
              />{' '}
              Automatically complete my film catalogue after import
            </label>
            <p>
              Matching uses film titles, release years and IDs. Your personal viewing data stays in
              this browser.
            </p>
            <label>
              Export folder
              <input
                type="file"
                multiple
                ref={(el) => el?.setAttribute('webkitdirectory', '')}
                onChange={(e) => void select([...(e.target.files ?? [])])}
              />
            </label>
            <label>
              CSV files
              <input
                type="file"
                accept=".csv"
                multiple
                onChange={(e) => void select([...(e.target.files ?? [])])}
              />
            </label>
            {files.length > 0 && (
              <>
                <p>{files.map((f) => f.path).join(' · ')}</p>
                <p>Record preview {preview}</p>
                <button
                  className="settings-primary"
                  onClick={() =>
                    run(async () => {
                      let result: ReturnType<typeof ingest> | undefined
                      await change(mode, (r) => {
                        const stats = ingest(files, r),
                          key = 'import:' + localId()
                        r.set(key, {
                          kind: 'import',
                          key,
                          updated: Date.now(),
                          summary: summary(stats),
                        })
                        result = stats
                      })
                      if (result) {
                        say('Import complete · ' + summary(result))
                        if (automatic && result.added + result.updated + result.duplicate > 0)
                          void afterImport(mode).catch(() =>
                            say(
                              'Import saved. Could not open the queue. Start matching from Overview.',
                            ),
                          )
                      }
                      set([])
                    })
                  }
                >
                  Confirm import
                </button>
              </>
            )}
          </fieldset>
          {history.length > 0 && (
            <details>
              <summary>Import history</summary>
              {history.map((r) => (
                <p key={r.key}>
                  {new Date(r.updated).toLocaleDateString()} · {r.summary}
                </p>
              ))}
            </details>
          )}
        </div>
      </section>
      {children}
      <section>
        <h2>Local storage and privacy</h2>
        <div>
          <p>
            Your archive lives in this browser on this device. Clearing site data can erase it.
            Persistent storage can reduce the risk of automatic removal.
          </p>
          <button
            onClick={() =>
              run(async () => {
                say(
                  (await navigator.storage?.persist?.())
                    ? 'Persistent storage granted. Keep a backup.'
                    : 'Persistence unavailable. Keep a backup.',
                )
              })
            }
          >
            Request persistent storage
          </button>
        </div>
      </section>
      <section>
        <h2>Backup and restore</h2>
        <div>
          <p>
            Keep a copy of your archive as a JSON file. When restoring, you can merge missing
            records or replace the entire archive.
          </p>
          <button
            className="settings-primary"
            onClick={() =>
              download(
                new Blob(
                  [
                    JSON.stringify({
                      schema: 1,
                      exported: new Date().toISOString(),
                      records: rows,
                    }),
                  ],
                  { type: 'application/json' },
                ),
                'cinematheque.json',
              )
            }
          >
            Download backup
          </button>
          <p>
            Palettes, moodboards, projects and their local images have a separate creative backup.
          </p>
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                const { backupCreative } = await import('../moodboards/backup')
                await backupCreative()
              })
            }
          >
            Download creative backup
          </button>
          <label>
            Merge creative backup
            <input
              type="file"
              accept=".json"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file)
                  void run(async () => {
                    try {
                      const { restoreCreative } = await import('../moodboards/backup')
                      if (await restoreCreative(file)) say('Missing creative records restored.')
                    } catch {
                      say(
                        'Could not finish merging. Check the creative backup and local storage. Existing records were kept.',
                      )
                    }
                  })
              }}
            />
          </label>
          <button
            onClick={() =>
              run(async () => {
                const json = await recovery(mode)
                if (!json) return say('No reconciliation backup is available.')
                download(
                  new Blob([json], { type: 'application/json' }),
                  'cinematheque-before-reconciliation.json',
                )
                say('Use Restore JSON backup and Replace archive to return to that snapshot.')
              })
            }
          >
            Download latest pre-reconciliation backup
          </button>
          <label>
            Restore JSON backup
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                load(null)
                try {
                  const f = e.target.files?.[0]
                  if (f) {
                    load(backup.parse(JSON.parse(await f.text())).records)
                    say('Backup validated. Choose how to restore.')
                  }
                } catch {
                  say('Invalid or incompatible backup.')
                }
              }}
            />
          </label>
          {restore &&
            [false, true].map((replace) => (
              <button
                key={String(replace)}
                className={replace ? 'settings-danger' : 'settings-primary'}
                onClick={() =>
                  run(async () => {
                    if (replace && !confirm('Replace all local archive records with this backup?'))
                      return
                    stop(mode)
                    await change(
                      mode,
                      (r) => {
                        if (replace) r.clear()
                        for (const v of restore) if (!r.has(v.key)) r.set(v.key, v)
                      },
                      undefined,
                      replace ? 'clear' : undefined,
                    )
                    if (replace) clearLegacy(mode)
                    load(null)
                    say('Backup restored.')
                  })
                }
              >
                {replace ? 'Replace archive' : 'Merge missing records'}
              </button>
            ))}
        </div>
      </section>
      <section className="settings-clear">
        <h2>Data management</h2>
        <div>
          <p>
            Clearing the archive deletes all personal records in this browser. Download a backup
            first if you want to keep them.
          </p>
          <button
            className="settings-danger"
            onClick={() =>
              run(async () => {
                if (confirm('Clear all records from this browser archive?')) {
                  stop(mode)
                  await change(mode, (r) => r.clear())
                  set([])
                  load(null)
                  clearLegacy(mode)
                  say('Archive cleared.')
                }
              })
            }
          >
            Clear archive
          </button>
        </div>
      </section>
      <p role="status">{busy ? 'Processing…' : message}</p>
    </>
  )
}
