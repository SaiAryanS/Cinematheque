import { useSyncExternalStore } from 'react'

// Keep gestures in sync even if the system setting changes after mount.
const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(onChange: () => void) {
  preference.addEventListener('change', onChange)
  return () => preference.removeEventListener('change', onChange)
}
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => preference.matches)
}
