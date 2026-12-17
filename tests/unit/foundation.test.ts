import { afterEach, describe, expect, it } from 'vitest'
import { matchPath } from 'react-router'
import { archivePath, directorPath, rooms, plannedRoutes } from '../../src/app/routes'
import { createReel } from '../../src/data/reel'
import { frames } from '../../src/mocks/frames'
import { useMuseum } from '../../src/state/museum'

describe('entrance studies', () => {
  const reel = createReel(frames)
  it('wraps backwards from the first frame', () =>
    expect(reel.at(-1)).toEqual({ frame: frames.at(-1), index: frames.length - 1 }))
  it('wraps forwards after the last frame', () =>
    expect(reel.at(reel.length)).toEqual({ frame: frames[0], index: 0 }))
  it('provides distinct descriptions for every still', () => {
    expect(new Set(frames.map((f) => f.alt.trim())).size).toBe(frames.length)
    for (const frame of frames) expect(frame.alt.trim()).toBeTruthy()
  })
})

describe('museum guide', () => {
  afterEach(() => useMuseum.getState().close())
  it('opens one panel at a time and resets on dismiss', () => {
    const { open, close } = useMuseum.getState()
    open('about')
    open('guide')
    expect(useMuseum.getState().panel).toBe('guide')
    close()
    expect(useMuseum.getState().panel).toBeNull()
  })
  it('lists unique rooms and keeps the showcase private', () => {
    expect(new Set(rooms.map((room) => room.path)).size).toBe(rooms.length)
    expect(plannedRoutes.some((route) => matchPath(route.path, '/design-system'))).toBe(false)
  })
  it.each(['/directors/12', '/films/7'])('resolves %s once', (path) => {
    expect(
      [...plannedRoutes, { path: archivePath }, { path: directorPath }].filter((route) =>
        matchPath(route.path, path),
      ),
    ).toHaveLength(1)
  })
})

import { exhibitions, collections } from '../../src/features/museum/content'
it('publishes three unique previews and reserves eight collections', () => {
  expect(new Set(exhibitions.map((item) => item.slug)).size).toBe(3)
  expect(collections).toHaveLength(8)
  for (const item of exhibitions) {
    expect(plannedRoutes.some((route) => matchPath(route.path, '/exhibitions/' + item.slug))).toBe(
      false,
    )
    expect(item.exercise).toContain('?')
  }
})
