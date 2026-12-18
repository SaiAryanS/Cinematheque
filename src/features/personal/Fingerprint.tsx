import type { analyse } from './analysis'

export function fingerprintValues({ ranked, watched }: ReturnType<typeof analyse>) {
  const fingerprint = [
    'Genres',
    'Directors',
    'Production countries',
    'Release decade',
    'Ratings',
  ].map((group) => {
    const ranks = ranked(group)
    return ranks.length ? Math.round((100 * ranks[0]![1].count) / watched.length) : 0
  })
  return fingerprint
}

export function Fingerprint({ fingerprint }: { fingerprint: number[] }) {
  const points = fingerprint
    .map((n, i) => {
      const angle = (i * Math.PI * 2) / 5 - Math.PI / 2
      return [100 + Math.cos(angle) * n * 0.85, 100 + Math.sin(angle) * n * 0.85].join(',')
    })
    .join(' ')
  return (
    <figure className="fingerprint">
      <svg width="200" viewBox="0 0 200 200" role="img" aria-label="Cinematic fingerprint">
        {[0.25, 0.5, 0.75, 1].map((scale) => (
          <circle
            key={scale}
            cx="100"
            cy="100"
            r={85 * scale}
            fill="none"
            stroke="currentColor"
            strokeOpacity={scale === 1 ? 1 : 0.3}
            strokeWidth=".55"
          />
        ))}
        {fingerprint.map((value, i) => {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2
          return (
            <g key={i}>
              <line
                x1="100"
                y1="100"
                x2={100 + 85 * Math.cos(a)}
                y2={100 + 85 * Math.sin(a)}
                stroke="currentColor"
                strokeWidth=".45"
              />
              <circle
                cx={100 + 0.85 * value * Math.cos(a)}
                cy={100 + 0.85 * value * Math.sin(a)}
                r="2"
                fill="currentColor"
              />
            </g>
          )
        })}
        <polygon points={points} fill="#B69A68" fillOpacity=".65" stroke="currentColor" />
      </svg>
      <figcaption>
        <span className="label">Cinematic fingerprint</span>
        <br />
        Clockwise from the top, the leading genre, director, country, decade and rating account for{' '}
        {fingerprint.join('%, ')}% of watched films respectively. Missing metadata contributes no
        observation.
      </figcaption>
    </figure>
  )
}
