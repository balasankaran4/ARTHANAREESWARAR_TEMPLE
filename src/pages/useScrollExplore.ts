import { useEffect, useRef } from 'react'

// Scrolling the home page flies the intro past the camera, brings the 3D
// portal forward, then opens Explore (same idea as a pinned scroll story).
export function useScrollExplore(exploring: boolean, available: boolean, open: () => void) {
  const track = useRef<HTMLDivElement>(null)
  const opener = useRef(open)
  opener.current = open
  const was = useRef(false)

  useEffect(() => {
    if (was.current && !exploring) window.scrollTo(0, 0)
    was.current = exploring
    document.documentElement.style.overflow = exploring ? 'hidden' : ''
    return () => { document.documentElement.style.overflow = '' }
  }, [exploring])

  useEffect(() => {
    const root = track.current
    if (!root || exploring) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    const clamp = (v: number) => Math.max(0, Math.min(1, v))
    const paint = () => {
      frame = 0
      const distance = root.offsetHeight - window.innerHeight
      const p = distance > 0 ? clamp(-root.getBoundingClientRect().top / distance) : 0
      const leave = clamp(p / .5)
      const arrive = clamp((p - .35) / .5)
      root.querySelectorAll<HTMLElement>('.hero, .journey, .spot, .skip').forEach(el => {
        el.style.opacity = leave ? String(1 - leave) : ''
        el.style.scale = leave && !still ? String(1 + leave * .35) : ''
        el.style.visibility = leave === 1 ? 'hidden' : ''
      })
      const portal = root.querySelector<HTMLElement>('.home-portal')
      if (portal) {
        portal.style.opacity = String(arrive)
        portal.style.visibility = arrive ? 'visible' : 'hidden'
        portal.style.transform = still ? '' : `perspective(1100px) translateZ(${(1 - arrive) * -430}px) rotateY(${(1 - arrive) * 25}deg)`
      }
      if (p > .97 && available) opener.current()
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(paint) }
    paint()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll) }
  }, [exploring, available])

  return track
}
