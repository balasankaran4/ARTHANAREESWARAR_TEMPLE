import { create } from 'zustand'
import { detectWebGL2 } from '../three/webgl'

interface Rendering {
  available: boolean
  performanceLimited: boolean
  setPerformanceLimited: (limited: boolean) => void
  disable: () => void
}

export const useRendering = create<Rendering>(set => ({
  available: detectWebGL2(),
  performanceLimited: false,
  setPerformanceLimited: performanceLimited => set({ performanceLimited }),
  disable: () => set({ available: false }),
}))
