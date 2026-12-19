import { useLayoutEffect, useRef } from 'react'
import { framing, type Frame } from './framing'
export const guides = [
  'Rule of thirds',
  'Central symmetry',
  'Golden ratio grid',
  'Golden spiral',
  'Diagonals',
  'Leading lines',
  'Centre crosshair',
  'Title safe',
  'Action safe',
]
function lines(t: number) {
  return 'M' + t + ' 0V100 M' + (100 - t) + ' 0V100 M0 ' + t + 'H100 M0 ' + (100 - t) + 'H100'
}
function spiral(r: number) {
  // Radius changes by phi per quarter turn. Work in physical units before normalizing to the frame.
  const pts = Array.from({ length: 241 }, (_, i) => {
    const t = (i * Math.PI) / 60,
      d = Math.pow((1 + Math.sqrt(5)) / 2, (-2 * t) / Math.PI)
    return [d * Math.cos(t), d * Math.sin(t)] as const
  })
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1])
  const x = Math.min(...xs),
    y = Math.min(...ys),
    w = Math.max(...xs) - x,
    h = Math.max(...ys) - y
  const scale = Math.min(r / w, 1 / h)
  return (
    'M' +
    pts
      .map(([a, b]) => [
        50 + (100 * (a - x - w / 2) * scale) / r,
        50 + 100 * (b - y - h / 2) * scale,
      ])
      .join(' L')
  )
}
export function Viewer({
  canvas,
  frame,
  mask,
  enabled,
}: {
  canvas: HTMLCanvasElement
  frame: Frame
  mask: boolean
  enabled: number[]
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.width = canvas.width
    el.height = canvas.height
    el.getContext('2d')?.drawImage(canvas, 0, 0)
  }, [canvas])
  const { width, height, left, top } = framing(canvas, frame)
  const r = frame.ratio
  const w = mask ? Math.max(r, width) : r,
    h = mask ? Math.max(1, height) : 1
  const unit = Math.min(1.6 / w, 1 / h)
  const ox = (1.6 - w * unit) / 2 - (mask ? Math.min(0, left) * unit : 0)
  const oy = (1 - h * unit) / 2 - (mask ? Math.min(0, top) * unit : 0)
  const box = (x: number, y: number, a: number, b: number) => ({
    left: (100 * (ox + x * unit)) / 1.6 + '%',
    top: 100 * (oy + y * unit) + '%',
    width: (100 * a * unit) / 1.6 + '%',
    height: 100 * b * unit + '%',
  })
  const paths = [
    lines(100 / 3),
    'M50 0V100',
    lines(38.1966),
    enabled.includes(3) ? spiral(r) : '',
    'M0 0L100 100 M0 100L100 0',
    'M0 100L50 40L100 100 M25 100L50 40L75 100',
    'M46 50H54 M50 46V54',
    'M10 10H90V90H10Z',
    'M5 5H95V95H5Z',
  ]
  return (
    <div className="ar-stage" data-mask={mask}>
      <canvas aria-hidden="true" ref={ref} style={box(left, top, width, height)} />
      <div className="ar-window" style={box(0, 0, r, 1)}>
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          {enabled.map((i) => (
            <path key={i} d={paths[i]} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </div>
    </div>
  )
}
