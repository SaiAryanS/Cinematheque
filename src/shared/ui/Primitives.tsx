import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { timing, easeOut } from '../motion/timing'
import { useReducedMotion } from '../motion/useReducedMotion'

export function Action({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  const reduce = useReducedMotion()
  const arrow = <ArrowRight size={24} strokeWidth={1.5} aria-hidden="true" />
  return (
    <motion.button
      type="button"
      className="action"
      onClick={onClick}
      initial="idle"
      whileHover="active"
      whileFocus="active"
    >
      {children}
      {reduce ? (
        <span>{arrow}</span>
      ) : (
        <motion.span
          variants={{ idle: { x: 0 }, active: { x: 5 } }}
          transition={{ duration: timing.hover, ease: easeOut }}
        >
          {arrow}
        </motion.span>
      )}
    </motion.button>
  )
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="label">{children}</span>
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <svg aria-hidden="true" viewBox="0 0 48 48" width="44" height="44">
        {Array.from({ length: 24 }, (_, index) => (
          <path
            key={index}
            transform={`rotate(${15 * index} 24 24)`}
            d="M22.4 1h3.2L24.6 17h-1.2Z"
            fill="currentColor"
          />
        ))}
      </svg>
      Cinematheque
    </span>
  )
}
