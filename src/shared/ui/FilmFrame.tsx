import type { Frame } from '../../types/frame'

export function FilmFrame({ frame, number }: { frame: Frame; number: string }) {
  return (
    <div className="film-frame">
      <div className="rail" aria-hidden="true">
        <span>▲ &nbsp; {number}</span>
      </div>
      <div className="negative">
        <img
          key={frame.src}
          src={frame.src}
          alt={frame.alt}
          width="1536"
          height="1024"
          fetchPriority="high"
        />
      </div>
      <div className="rail" aria-hidden="true">
        <span>35 MM</span>
      </div>
    </div>
  )
}
