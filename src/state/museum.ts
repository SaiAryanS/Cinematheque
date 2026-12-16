import { create } from 'zustand'

type Panel = 'guide' | 'about' | 'credits'
interface MuseumState {
  panel: Panel | null
  open: (panel: Panel) => void
  close: () => void
}
export const useMuseum = create<MuseumState>((set) => ({
  panel: null,
  open: (panel) => set({ panel }),
  close: () => set({ panel: null }),
}))
