// Interpretive connections are dashed in both the celestial and geographic views.
export function ConnectionLine({
  from,
  to,
  active,
  reading,
}: {
  from: readonly [number, number]
  to: readonly [number, number]
  active: boolean
  reading: boolean
}) {
  return (
    <line
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
      stroke={active ? 'var(--gold)' : 'var(--rose)'}
      strokeWidth={active ? 2 : 1}
      strokeDasharray={reading ? '5 6' : undefined}
    />
  )
}
