import { useSyncExternalStore } from 'react'

export function mediaHook(query: string) {
  const media = window.matchMedia(query)
  function subscribe(update: () => void) {
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }
  return function useMedia() {
    return useSyncExternalStore(subscribe, () => media.matches)
  }
}
