import {
  lazy,
  Suspense,
  useCallback,
  useState,
  useRef,
  type CSSProperties,
} from 'react'
import {
  ArrowUpRight,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
  ArrowLeft,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { LanguageSwitch } from '../components/ui/LanguageSwitch'
import { useJourney } from '../animations/cinematics/useJourney'
import { useReducedMotion } from '../accessibility/motion'
import { useRendering } from '../state/rendering'
import { WebGLBoundary } from '../three/WebGLBoundary'
import '../styles/home.css'

import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const Scene = lazy(() => import('../three/scenes/CinematicScene'))
export function Home() {
  const { t } = useTranslation()
  const available = useRendering((s) => s.available)
  const reduced = useReducedMotion()
  const [simple, setSimple] = useState(false)
  const [ready, setReady] = useState(false)
  const loaded = useCallback(() => setReady(true), [])
  const [explore, setExplore] = useState(false)
  const [menu, setMenu] = useState(false)
  const [size, setSize] = useState(0)
  const [notice, setNotice] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const marker = useRef<HTMLButtonElement>(null)
  const view = useRef<OrbitControls | null>(null)
  const still = simple || !available
  const { clock, time, playing, toggle, seek } = useJourney(
    ready,
    reduced || still,
  )
  const done = time >= 6.99 || still
  function reset() {
    view.current?.reset()
  }
  function home() {
    setMenu(false)
    setExplore(false)
    reset()
    seek(7)
  }
  function open() {
    setMenu(false)
    seek(7)
    setSimple(false)
    setExplore(true)
  }
  function preview(key: string) {
    setMenu(false)
    setNotice(key)
    dialog.current?.showModal()
  }
  function zoom(step: number) {
    const controls = view.current
    if (!controls) return
    if (step > 0) controls.dollyIn(1 / 1.15)
    else controls.dollyOut(1 / 1.15)
    controls.update()
  }
  const style = {
    '--scale': 1 + size * 0.08,
    '--reveal': still ? 1 : Math.max(0, time - 6),
    '--progress': (time / 7) * 100 + '%',
  } as CSSProperties
  return (
    <div
      className={
        'home' +
        (explore && available ? ' exploring' : '') +
        (still ? ' simple' : '')
      }
      style={style}
      onKeyDown={(e) => {
        if (e.key === 'Escape') home()
      }}
    >
      {!still && (
        <WebGLBoundary fallback={null}>
          <Suspense fallback={null}>
            <Scene
              clock={clock}
              loaded={loaded}
              explore={explore}
              view={view}
              marker={marker}
            />
          </Suspense>
        </WebGLBoundary>
      )}
      <div className="shade" />
      {!ready && !still && (
        <div role="status" className="loading">
          E-Guide
        </div>
      )}
      {!explore || !available ? (
        <>
          <header className={'mast' + (menu ? ' expanded' : '')}>
            <button onClick={home} className="brand">
              <svg
                aria-hidden="true"
                viewBox="0 0 64 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinejoin="round"
              >
                <path d="M1 45h62M4 45l5-11h46l5 11M12 34l4-11h32l4 11M20 23l3-11h18l3 11M27 12V3h10v9" />
              </svg>
              E-Guide
            </button>
            <nav aria-label={t('menu')}>
              <button aria-current="page" onClick={home}>
                {t('home')}
              </button>
              <button onClick={available ? open : () => preview('explore')}>
                {t('explore')}
              </button>
              <Link to="/history">{t('history')}</Link>
              <button onClick={() => preview('library')}>{t('library')}</button>
            </nav>
            <div className="prefs">
              <LanguageSwitch />
              <div className="sizes">
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    disabled={size === d}
                    aria-label={t(d < 0 ? 'smaller' : 'bigger')}
                    onClick={() => setSize(size + d)}
                  >
                    A{d < 0 ? '−' : '+'}
                  </button>
                ))}
              </div>
            </div>
            <button
              className="hamb"
              aria-expanded={menu}
              aria-label={t('menu')}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </header>
          <main className="hero" inert={time < 6 && !still}>
            <p>{t('temple')}</p>
            <h1>{t('title')}</h1>
            <em>{t('sub')}</em>
            <div className="actions">
              <button
                className="primary"
                onClick={available ? open : () => preview('explore')}
              >
                {t('begin')} <ArrowUpRight />
              </button>
              {available ? (
                <button className="under" onClick={() => setSimple(!simple)}>
                  {t(simple ? 'cinematic' : 'simple')}
                </button>
              ) : (
                <span>{t('fallback')}</span>
              )}
            </div>
          </main>
          {!still && (
            <button
              hidden={!done || !ready}
              ref={marker}
              className="spot"
              onClick={open}
            >
              <span />
              {t('hotspot')}
            </button>
          )}
          {!done && (
            <button className="skip" onClick={() => seek(7)}>
              {t('skip')} ↗
            </button>
          )}
          {!still && (
            <footer className="journey">
              <button
                disabled={!ready}
                className="transport"
                aria-label={t(playing ? 'pause' : done ? 'replay' : 'play')}
                onClick={toggle}
              >
                {playing ? (
                  <Pause fill="currentColor" />
                ) : done ? (
                  <RotateCcw />
                ) : (
                  <Play fill="currentColor" />
                )}
              </button>
              <div className="track">
                <input
                  disabled={!ready}
                  aria-label={t('progress')}
                  type="range"
                  min="0"
                  max="7"
                  step=".01"
                  value={time}
                  onChange={(e) => seek(+e.target.value)}
                />
                <div>
                  {['manuscript', 'doors', 'ascend'].map((key, i) => (
                    <button
                      disabled={!ready}
                      key={key}
                      onClick={() => seek([1, 2, 5][i], true)}
                    >
                      0{i + 1} <span>{t(key)}</span>
                    </button>
                  ))}
                </div>
              </div>
            </footer>
          )}
        </>
      ) : (
        <div
          className="tools"
          onKeyDown={(e) => {
            const controls = view.current
            if (!controls || !e.key.startsWith('Arrow')) return
            e.preventDefault()
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
              controls.rotateLeft(e.key === 'ArrowLeft' ? 0.1 : -0.1)
            else controls.rotateUp(e.key === 'ArrowUp' ? 0.1 : -0.1)
            controls.update()
          }}
        >
          <button autoFocus onClick={home}>
            <ArrowLeft />
            {t('back')}
          </button>
          <span>{t('model')}</span>
          <button aria-label={t('zoom') + ' −'} onClick={() => zoom(-0.1)}>
            <Minus />
          </button>
          <button aria-label={t('zoom') + ' +'} onClick={() => zoom(0.1)}>
            <Plus />
          </button>
          <button aria-label={t('reset')} onClick={reset}>
            <RotateCcw />
          </button>
        </div>
      )}
      <dialog ref={dialog} aria-label={t(notice || 'menu')}>
        <h2>{t(notice || 'menu')}</h2>
        <p>
          {!available && notice === 'explore'
            ? t('fallback')
            : t('unavailable')}
        </p>
        <button className="under" onClick={() => dialog.current?.close()}>
          {t('close')}
        </button>
      </dialog>
    </div>
  )
}
