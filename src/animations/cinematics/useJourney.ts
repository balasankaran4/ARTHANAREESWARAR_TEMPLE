import { useRef, useEffect, useState } from 'react'
import { gsap } from '../gsap'

export function useJourney(ready: boolean, still: boolean) {
  const clock = useRef({ time: 0 })
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const obj = clock.current
    const start = obj.time
    const tl = gsap.timeline({
      paused: true,
      onUpdate: () => setTime(obj.time),
      onComplete: () => setPlaying(false),
    })
    tl.fromTo(obj, { time: 0 }, { time: 7, duration: 7, ease: 'none' })
    timeline.current = tl
    if (still || start === 7) tl.seek(7, false)
    else if (ready) tl.play(start)
    setPlaying(tl.isActive() || Boolean(ready && !still && tl.time() < 7))
    return () => {
      tl.kill()
    }
  }, [ready, still])
  function seek(n: number, play = false) {
    const tl = timeline.current
    tl?.pause().seek(n, false)
    setTime(n)
    if (play) tl?.play()
    setPlaying(play)
  }
  return {
    clock,
    time,
    playing,
    seek,
    toggle: () => seek(time >= 7 ? 0 : time, !playing),
  }
}
