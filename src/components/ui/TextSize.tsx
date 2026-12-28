import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

const KEY = 'text-scale'
const read = () => {
  try { return Number(localStorage.getItem(KEY)) || 1 } catch { return 1 }
}
const apply = (value: number) => document.documentElement.style.setProperty('--text-scale', String(value))
apply(read())

export function TextSize() {
  const ta = useTranslation().i18n.language.startsWith('ta')
  const [scale, setScale] = useState(read)
  useEffect(() => {
    apply(scale)
    try { localStorage.setItem(KEY, String(scale)) } catch { /* storage blocked */ }
  }, [scale])
  const step = (by: number) => setScale(v => Math.round(Math.min(1.3, Math.max(.9, v + by)) * 10) / 10)
  return <div className="text-size">
    <button type="button" onClick={() => step(-.1)} disabled={scale <= .9} aria-label={ta ? 'எழுத்தைச் சிறிதாக்கு' : 'Smaller text'}>A−</button>
    <button type="button" onClick={() => step(.1)} disabled={scale >= 1.3} aria-label={ta ? 'எழுத்தைப் பெரிதாக்கு' : 'Larger text'}>A+</button>
  </div>
}
