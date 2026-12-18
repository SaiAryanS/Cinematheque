import { create } from 'zustand'
import type { Mode, Status } from '../../types/films'
import { get, CatalogueError } from '../../data/films'
import { enrich, plan, retry } from './match'
import { read, type Identity, type Metadata } from './store'

type Phase = 'idle' | 'running' | 'paused' | 'cancelled' | 'finished' | 'interrupted'
interface Job {
  phase: Phase
  attempt?: string
  retryOnly: boolean
  message: string
  controller?: AbortController
  work?: Identity[]
}
const visible = new Map<Mode, Set<string>>()
export function prioritise(mode: Mode, keys: string[]) {
  const set = new Set(keys)
  visible.set(mode, set)
  return () => {
    if (visible.get(mode) === set) visible.delete(mode)
  }
}
const key = (mode: Mode) => 'cinematheque.enrichment.' + mode
function initial(mode: Mode): Job {
  let previous: string | null = null
  try {
    if (typeof window !== 'undefined') previous = localStorage.getItem(key(mode))
  } catch {
    /* Persisted film states still determine the queue. */
  }
  return previous
    ? {
        phase: 'paused',
        retryOnly: previous === 'retry',
        attempt: previous.startsWith('improved-') ? previous : undefined,
        message: 'Matching paused. Resume unfinished work.',
      }
    : { phase: 'idle', retryOnly: false, message: '' }
}
export const useQueue = create<Record<Mode, Job>>(() => ({
  live: initial('live'),
  fixture: initial('fixture'),
}))
function publish(mode: Mode, job: Job) {
  try {
    if (typeof window !== 'undefined') {
      if (['running', 'paused', 'interrupted'].includes(job.phase))
        localStorage.setItem(key(mode), job.attempt ?? (job.retryOnly ? 'retry' : 'all'))
      else localStorage.removeItem(key(mode))
    }
  } catch {
    /* Resume can also be started from the stored film records. */
  }
  useQueue.setState({ [mode]: job })
}
export function stop(mode: Mode, pause = false) {
  const current = useQueue.getState()[mode]
  current.controller?.abort()
  publish(mode, {
    phase: pause ? 'paused' : 'cancelled',
    retryOnly: pause && current.retryOnly,
    attempt: pause ? current.attempt : undefined,
    message: pause ? 'Matching paused.' : 'Matching cancelled. Completed records are preserved.',
  })
}
// Read the committed snapshot, never the stale props from before the import.
export async function afterImport(mode: Mode) {
  const rows = await read(mode)
  const films = rows.filter((r) => r.kind === 'film')
  const meta = new Map(rows.filter((r) => r.kind === 'meta').map((m) => [m.id, m]))
  const recent = rows
    .filter((r) => r.kind === 'diary')
    .filter((e) => !e.deleted)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((e) => e.film)
  await start(mode, plan(films, meta, [], recent), meta)
}
function failure(e: unknown) {
  if (e instanceof CatalogueError) {
    if (e.status === 429)
      return 'TMDB rate limit reached. Wait before resuming, then retry failed requests.'
    if (e.code === 'authentication' || e.status === 401 || e.status === 403)
      return 'TMDB declined access. Check the backend credentials before resuming.'
    if (e.code === 'configuration')
      return 'The backend needs TMDB access configured before matching.'
    if (e.status >= 400)
      return 'Catalogue API error (' + e.status + '). Check the backend, then resume or retry.'
  }
  if (e instanceof DOMException)
    return 'Browser storage interrupted the save. Check available storage and resume.'
  return 'Catalogue unavailable. Check the backend connection and catalogue mode, then resume.'
}
// The job belongs to the application tab, independently of route mounts.
export async function start(
  mode: Mode,
  films: Identity[],
  meta: Map<number, Metadata>,
  retryOnly = false,
  attempt?: string,
) {
  if (!films.length) return
  const active = useQueue.getState()[mode]
  if (active.controller) {
    if (active.work) {
      const queued = new Set(active.work.map((f) => f.key))
      for (const f of films)
        if (!queued.has(f.key)) {
          active.work.push(f)
          queued.add(f.key)
        }
    }
    return
  }
  const empty = new Set<string>()
  const work = [...new Map(films.map((f) => [f.key, f])).values()]
  const controller = new AbortController()
  publish(mode, {
    phase: 'running',
    retryOnly,
    attempt,
    controller,
    work,
    message: 'Matching and enriching films. You can continue exploring the museum.',
  })
  try {
    const status = await retry(() => get<Status>('status', controller.signal), controller.signal)
    if (status.mode !== mode) throw Error('Catalogue unavailable')
    if (!status.configured) {
      if (!controller.signal.aborted)
        publish(mode, {
          phase: 'interrupted',
          retryOnly,
          attempt,
          message: 'TMDB access is not configured on the backend. Configure it and resume.',
        })
      return
    }
    await enrich(mode, work, meta, controller.signal, () => visible.get(mode) ?? empty, attempt)
    if (!controller.signal.aborted)
      publish(mode, {
        phase: 'finished',
        retryOnly: false,
        message: 'Queue finished. Check failed and unresolved films below.',
      })
  } catch (e) {
    if (controller.signal.aborted) return
    controller.abort()
    publish(mode, {
      phase: 'interrupted',
      retryOnly,
      attempt,
      message: failure(e),
    })
  }
}
