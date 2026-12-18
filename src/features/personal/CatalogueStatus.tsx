import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { Mode } from '../../types/films'
import type { Row, Identity, Metadata } from './store'
import { groups } from './reconcile'
import { ReviewDialog, MatchReview, DuplicateReview } from './Review'
import { counts } from './match'
import { start, stop, useQueue } from './queue'

export function CatalogueStatus({
  rows,
  mode,
  films,
  meta,
  begin,
  review,
}: {
  rows: Row[]
  mode: Mode
  films: Identity[]
  meta: Map<number, Metadata>
  begin: (retryOnly: boolean) => void
  review?: () => void
}) {
  const job = useQueue((state) => state[mode])
  const p = useMemo(() => counts(films, meta), [films, meta])
  const [panel, open] = useState<'match' | 'duplicates'>()
  const duplicates = useMemo(() => groups(rows), [rows])
  const verified = duplicates.filter((g) => g.verified).length
  const unresolved = films.filter(
    (f) => !f.tmdb && (f.status === 'review' || f.status === 'unmatched'),
  )
  const remaining = unresolved.filter((f) => !job.attempt || f.attempt !== job.attempt)
  const resume = job.attempt && remaining.length > 0
  const merged = films.reduce((n, f) => n + (f.merged?.length ?? 0), 0)
  if (!p.total) return null
  const running = job.phase === 'running'
  const resumable = job.phase === 'paused' || job.phase === 'interrupted'
  const retry = resumable && job.retryOnly && p.failed > 0
  const issues = [
    p.pending && p.pending + ' pending',
    p.review + ' ambiguous',
    p.unmatched + ' unmatched',
    p.failed && p.failed + ' failed',
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <>
      <div className="catalogue-status" role="region" aria-label="Film catalogue status">
        <div>
          <b>Film catalogue · {p.total} entries</b>
          <span>
            {p.matched} matched · {p.enriched} enriched ·{' '}
            {films.filter((f) => f.tmdb && f.status === 'automatic').length} automatically resolved
          </span>
        </div>
        <progress aria-label="Fully enriched films" value={p.enriched} max={p.total} />
        {issues && <p>{issues}</p>}
        {(p.pending > 0 || p.failed > 0 || running) && (
          <p>Matching shares only film titles, years and IDs. Ratings and reviews stay here.</p>
        )}
        <p role="status">{job.message}</p>
        <div>
          {running ? (
            <button onClick={() => stop(mode, true)}>Pause matching</button>
          ) : (
            <>
              {!!unresolved.length && (
                <>
                  <button
                    className="catalogue-start"
                    onClick={() =>
                      void start(
                        mode,
                        resume ? remaining : unresolved,
                        meta,
                        false,
                        resume ? job.attempt : 'improved-' + Date.now(),
                      )
                    }
                  >
                    {resume ? 'Resume improved matching' : 'Retry with improved matching'} (
                    {resume ? remaining.length : unresolved.length})
                  </button>
                  <button onClick={() => open('match')}>Compare candidates</button>
                </>
              )}
              {p.pending > 0 && (
                <button className="catalogue-start" onClick={() => begin(false)}>
                  {resumable && !retry && !resume
                    ? 'Resume matching'
                    : 'Complete my film catalogue'}
                </button>
              )}
              {p.failed > 0 && (
                <button onClick={() => begin(true)}>
                  {retry ? 'Resume failed requests' : 'Retry failed requests'}
                </button>
              )}
            </>
          )}
          {(running || resumable) && <button onClick={() => stop(mode)}>Cancel matching</button>}
          {p.review > 0 &&
            (review ? (
              <button onClick={review}>Review ambiguous matches</button>
            ) : (
              <Link to="/archive/library" state={{ review: true }}>
                Review ambiguous matches →
              </Link>
            ))}
          {p.unmatched > 0 && <span>Find unmatched films in Library → Matching status.</span>}
        </div>
        <p>
          {verified} verified duplicate groups · {duplicates.length - verified} uncertain duplicate
          groups · {merged} records reconciled
        </p>
        {!running && duplicates.length > 0 && (
          <button onClick={() => open('duplicates')}>Preview duplicates</button>
        )}
      </div>
      {panel && (
        <ReviewDialog
          title={panel === 'match' ? 'Film matching' : 'Duplicate preview'}
          close={() => open(undefined)}
        >
          {panel === 'match' ? (
            <MatchReview mode={mode} meta={meta} films={films} unresolved={unresolved} />
          ) : (
            <DuplicateReview mode={mode} total={films.length} rows={rows} groups={duplicates} />
          )}
        </ReviewDialog>
      )}
    </>
  )
}
