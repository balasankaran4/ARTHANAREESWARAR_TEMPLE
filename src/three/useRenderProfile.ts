import { useReducedMotion } from '../accessibility/motion'
import { mediaHook } from '../hooks/useMedia'
import { useRendering } from '../state/rendering'

const useCompact = mediaHook('(width < 48rem)')

export function useRenderProfile() {
  const compact = useCompact()
  const reducedMotion = useReducedMotion()
  const { available, performanceLimited } = useRendering()
  const low = compact || performanceLimited || navigator.hardwareConcurrency <= 4
  return {
    quality: !available ? 'static' : low ? 'low' : 'high',
    dpr: Math.min(window.devicePixelRatio, low ? 1.25 : 2),
    animate: available && !reducedMotion,
  } as const
}
