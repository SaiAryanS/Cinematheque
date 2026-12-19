import { create } from 'zustand'

const storageKey = 'cinematheque.effects.v1'
const system = window.matchMedia('(prefers-reduced-motion: reduce)')
export const modes = { full: 'Full Cinematic', subtle: 'Subtle', minimal: 'Minimal' } as const
export type Mode = keyof typeof modes
function read(): Mode {
  try {
    const value = localStorage.getItem(storageKey)
    if (value === 'full' || value === 'minimal') return value
  } catch {
    /* Private browsing can deny storage. */
  }
  return 'subtle'
}
const selected = read()
export const useEffects = create<{ selected: Mode; effective: Mode; system: boolean }>(() => ({
  selected,
  effective: system.matches ? 'minimal' : selected,
  system: system.matches,
}))
function sync(mode: Mode) {
  useEffects.setState({
    selected: mode,
    system: system.matches,
    effective: system.matches ? 'minimal' : mode,
  })
}
export function chooseEffects(mode: Mode) {
  sync(mode)
  try {
    localStorage.setItem(storageKey, mode)
  } catch {
    /* Keep the session preference. */
  }
}
export function useReducedMotion() {
  return useEffects((s) => s.effective === 'minimal')
}
export function bindEffects() {
  const root = document.documentElement
  const hardware = navigator as Navigator & {
    deviceMemory?: number
    connection?: { saveData?: boolean }
  }
  root.toggleAttribute(
    'data-constrained',
    hardware.hardwareConcurrency <= 4 ||
      (hardware.deviceMemory ?? 8) <= 4 ||
      !!hardware.connection?.saveData,
  )
  const apply = () => {
    root.dataset.effects = useEffects.getState().effective
    if (root.dataset.effects === 'minimal')
      root.querySelector('.shutter')?.classList.remove('shutter')
  }
  const change = () => sync(useEffects.getState().selected)
  const storage = (e: StorageEvent) => {
    if (!e.key || e.key === storageKey) sync(read())
  }
  const visibility = () => root.toggleAttribute('data-paused', document.hidden)
  const unsubscribe = useEffects.subscribe(apply)
  system.addEventListener('change', change)
  window.addEventListener('storage', storage)
  document.addEventListener('visibilitychange', visibility)
  change()
  visibility()
  return () => {
    unsubscribe()
    system.removeEventListener('change', change)
    window.removeEventListener('storage', storage)
    document.removeEventListener('visibilitychange', visibility)
    delete root.dataset.effects
    root.removeAttribute('data-paused')
    root.removeAttribute('data-constrained')
  }
}
