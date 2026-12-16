import type { Frame } from '../types/frame'

export interface Reel {
  readonly length: number
  at(position: number): { frame: Frame; index: number }
}

// Positions wrap so the controls can move in either direction from frame one.
export function createReel(frames: readonly [Frame, ...Frame[]]): Reel {
  const length = frames.length
  return {
    length,
    at(position) {
      const index = ((position % length) + length) % length
      return { frame: frames[index]!, index }
    },
  }
}
