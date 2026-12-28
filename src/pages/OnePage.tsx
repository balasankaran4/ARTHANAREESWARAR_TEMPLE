import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LanguageSwitch } from '../components/ui/LanguageSwitch'
import { TextSize } from '../components/ui/TextSize'
import { Home } from './Home'
import { History } from './History'
import { Library } from './Library'
import '../styles/onepage.css'

const sections = ['home', 'history', 'library'] as const

export function OnePage() {
  const { t } = useTranslation()
  const location = useLocation()
  const root = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<string>('home')
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

  // /history and /library open the same page at that section.
  useEffect(() => {
    if (typeof location.state?.restoreScrollY === 'number') return
    const id = location.pathname.slice(1)
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView())
  }, [location.pathname, location.state])

  // 3D scroll: each section tilts up into place as it arrives.
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    const paint = () => {
      frame = 0
      const height = window.innerHeight
      let current = 'home'
      root.current?.querySelectorAll<HTMLElement>('.site-section').forEach(section => {
        const top = section.getBoundingClientRect().top
        if (top < height * .5) current = section.id
        const inner = section.firstElementChild as HTMLElement | null
        if (!inner || still || section.id === 'home') return
        const p = Math.max(0, Math.min(1, (top - height * .15) / (height * .85)))
        inner.style.transform = p ? `perspective(1200px) translateY(${p * 60}px) rotateX(${p * 22}deg) scale(${1 - p * .1})` : ''
        inner.style.opacity = p ? String(1 - p * .5) : ''
      })
      setActive(current)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(paint) }
    paint()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll) }
  }, [])

  return <div className="site" ref={root}>
    <header className="site-nav">
      <button type="button" className="site-brand" onClick={() => go('home')}>E-Guide</button>
      <nav>{sections.map(id => <Link key={id} to={id === 'home' ? '/' : `/${id}`} aria-current={active === id} onClick={() => go(id)}>{t(id)}</Link>)}</nav>
      <div className="site-prefs"><LanguageSwitch /><TextSize /></div>
    </header>
    <div className="site-section" id="home"><Home /></div>
    <div className="site-section" id="history"><History /></div>
    <div className="site-section" id="library"><Library /></div>
  </div>
}
