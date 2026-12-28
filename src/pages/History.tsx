import { TextSize } from '../components/ui/TextSize'
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowDown, ArrowRight, BookOpen, ChevronLeft, ChevronRight, Expand, Headphones, Info, RotateCcw, X } from 'lucide-react'
import { LanguageSwitch } from '../components/ui/LanguageSwitch'
import { historyChapters, historyEntries } from '../content/history'
import { libraryDocuments } from '../content/library'
import '../styles/history.css'


const copy = {
  en: {
    home: 'Home', explore: 'Explore', history: 'History', library: 'Library', language: 'Language',
    eyebrow: 'A living archive · Tiruchengode', title: 'Journey Through Time', subtitle: 'Explore the stories, records and memories connected with the hill temple.', begin: 'Begin history', timeline: 'Explore timeline', skip: 'Skip introduction', scroll: 'Scroll to explore',
    chapter: 'Chapter', of: 'of', placeholder: 'Development placeholder', noHistory: 'Verified historical material has not been added to this chapter yet.', noClaim: 'No dates or historical claims are shown until supporting material has been reviewed.', illustrative: 'Illustrative study · not an archival photograph', visualNote: 'This artwork is a visual aid only. It is not evidence of the temple’s historical appearance.',
    sources: 'View sources', sourceTitle: 'Sources & evidence', noSources: 'No source documents are connected yet. The Library will link here when reviewed records are available.', original: 'Read original', noOriginal: 'No verified original text has been added yet.', listen: 'Listen', noAudio: 'No verified audio recording is available yet.', related: 'Related stories', none: 'Related entries will appear after the archive is populated.', previous: 'Previous chapter', next: 'Next chapter', progress: 'Chapter progress',
    zoom: 'Lens magnification', reset: 'Reset lens', magnifier: 'Move the magnifying glass across this illustrative study. Arrow keys move it; plus and minus adjust magnification.',
    book: 'Open storybook', bookTitle: 'Reading room', page: 'Page', close: 'Close', fullscreen: 'Fullscreen reading', smaller: 'Decrease text size', bigger: 'Increase text size', normal: 'Simple reading mode', normalOn: 'Reading mode enabled', bookPending: 'Reviewed chapter text will be placed here when source material is available.',
    compare: 'Then & now', comparePending: 'Comparison is unavailable until matching, verified historical and present-day photographs are provided.', status: 'Content status', pending: 'Pending review', disputed: 'Disputed', verified: 'Verified', openChapter: 'Open chapter', menu: 'Primary navigation', back: 'Back to home',
  },
  ta: {
    home: 'முகப்பு', explore: 'ஆராய்க', history: 'வரலாறு', library: 'நூலகம்', language: 'மொழி',
    eyebrow: 'நினைவுகளின் களஞ்சியம் · திருச்செங்கோடு', title: 'காலத்தின் வழியே ஒரு பயணம்', subtitle: 'மலைக்கோயிலுடன் தொடர்புடைய பதிவுகள், கதைகள், நினைவுகளை ஆராயுங்கள்.', begin: 'வரலாற்றைத் தொடங்குக', timeline: 'காலவரிசையைப் பார்க்க', skip: 'அறிமுகத்தைத் தவிர்', scroll: 'கீழே சென்று ஆராய்க',
    chapter: 'அத்தியாயம்', of: '/', placeholder: 'உருவாக்கப் பணிக்கான மாதிரி', noHistory: 'இந்த அத்தியாயத்திற்கான சரிபார்க்கப்பட்ட வரலாற்றுத் தகவல் இன்னும் சேர்க்கப்படவில்லை.', noClaim: 'ஆதாரங்கள் ஆய்வு செய்யப்படும் வரை தேதிகளும் வரலாற்றுக் கூற்றுகளும் காட்டப்படாது.', illustrative: 'விளக்கப் படம் · வரலாற்றுப் புகைப்படம் அல்ல', visualNote: 'இது காட்சிக்கான விளக்கப் படம் மட்டுமே; கோயிலின் வரலாற்றுத் தோற்றத்திற்கான சான்றல்ல.',
    sources: 'ஆதாரங்களைக் காண', sourceTitle: 'ஆதாரங்களும் சான்றுகளும்', noSources: 'ஆய்வு செய்யப்பட்ட பதிவுகள் கிடைத்ததும் நூலக இணைப்புகள் சேர்க்கப்படும்.', original: 'மூலத்தைப் படிக்க', noOriginal: 'சரிபார்க்கப்பட்ட மூல உரை இன்னும் சேர்க்கப்படவில்லை.', listen: 'கேட்க', noAudio: 'சரிபார்க்கப்பட்ட ஒலிப்பதிவு இன்னும் இல்லை.', related: 'தொடர்புடைய கதைகள்', none: 'களஞ்சியம் நிரப்பப்பட்டதும் தொடர்புடைய பதிவுகள் இங்கே தோன்றும்.', previous: 'முந்தைய அத்தியாயம்', next: 'அடுத்த அத்தியாயம்', progress: 'அத்தியாய முன்னேற்றம்',
    zoom: 'லென்ஸ் பெரிதாக்கம்', reset: 'லென்ஸை மீட்டமை', magnifier: 'விளக்கப் படத்தின் மீது பூதக்கண்ணாடியை நகர்த்தவும். அம்புக்குறிகள் நகர்த்தும்; கூட்டல் மற்றும் கழித்தல் பெரிதாக்கத்தை மாற்றும்.',
    book: 'கதைப்புத்தகத்தைத் திற', bookTitle: 'வாசிப்பு அறை', page: 'பக்கம்', close: 'மூடு', fullscreen: 'முழுத்திரை வாசிப்பு', smaller: 'எழுத்தைக் குறைக்க', bigger: 'எழுத்தைக் கூட்ட', normal: 'எளிய வாசிப்பு முறை', normalOn: 'வாசிப்பு முறை இயக்கத்தில்', bookPending: 'ஆதாரங்கள் கிடைத்ததும் ஆய்வு செய்யப்பட்ட அத்தியாய உரை இங்கே சேர்க்கப்படும்.',
    compare: 'அன்றும் இன்றும்', comparePending: 'பொருந்தும் சரிபார்க்கப்பட்ட பழைய மற்றும் தற்போதைய புகைப்படங்கள் கிடைக்கும் வரை ஒப்பீடு இல்லை.', status: 'உள்ளடக்க நிலை', pending: 'ஆய்வு நிலுவையில்', disputed: 'கருத்து வேறுபாடு', verified: 'சரிபார்க்கப்பட்டது', openChapter: 'அத்தியாயத்தைத் திற', menu: 'முதன்மை வழிசெலுத்தல்', back: 'முகப்புக்குத் திரும்பு',
  },
}

// Reads the chapter text aloud with the phone's own voice.
function ListenButton({ text, ta, label, onProblem }: { text: string; ta: boolean; label: string; onProblem: (message: string) => void }) {
  const [playing, setPlaying] = useState(false)
  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  function toggle() {
    const synth = window.speechSynthesis
    if (!synth) return onProblem(ta ? 'இந்த உலாவியில் வாசிக்கும் வசதி இல்லை.' : 'This browser cannot read text aloud.')
    synth.cancel()
    if (playing) return setPlaying(false)
    const lang = ta ? 'ta' : 'en'
    const voices = synth.getVoices()
    const voice = voices.find(v => v.lang.replace('_', '-') === `${lang}-IN`) ?? voices.find(v => v.lang.toLowerCase().startsWith(lang))
    if (ta && voices.length && !voice) return onProblem('இந்தக் கருவியில் தமிழ்க் குரல் இல்லை. Settings → Text-to-speech-இல் தமிழை நிறுவவும்.')
    // Short pieces: some browsers stop a long reading halfway.
    const parts = text.split(/\n+|(?<=[.!?])\s+(?=[^a-z\d])/).filter(part => part.trim())
    parts.forEach((part, index) => {
      const speech = new SpeechSynthesisUtterance(part)
      speech.lang = `${lang}-IN`
      if (voice) speech.voice = voice
      speech.rate = .95
      if (index === parts.length - 1) speech.onend = () => setPlaying(false)
      synth.speak(speech)
    })
    setPlaying(true)
  }

  return <button type="button" className="history-text-button" aria-pressed={playing} onClick={toggle}><Headphones size={19}/>{playing ? (ta ? 'நிறுத்து' : 'Stop') : label}</button>
}

function HeroVideo() {
  return <div className="history-intro-art"><div className="history-leaf history-leaf-a" aria-hidden="true"/><div className="history-leaf history-leaf-b" aria-hidden="true"/>
    <video className="history-hero-video" src={`${import.meta.env.BASE_URL}videos/temple.mp4`} poster={`${import.meta.env.BASE_URL}videos/temple-poster.jpg`} autoPlay loop playsInline muted />
  </div>
}


const entryFor = (chapter: string) => historyEntries.find(entry => entry.chapter === chapter)

export function History() {
  const { i18n } = useTranslation()
  const ta = i18n.language.startsWith('ta')
  const t = (key: keyof typeof copy.en) => copy[ta ? 'ta' : 'en'][key]
  const [reading, setReading] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const [lens, setLens] = useState({ x: 62, y: 48 })
  const [zoom, setZoom] = useState(1.8)
  const [bookOpen, setBookOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [simple, setSimple] = useState(false)
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const timelineRef = useRef<HTMLElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef(false)
  const chapter = historyChapters[active]
  const inscription = `${import.meta.env.BASE_URL}images/inscriptions/${historyChapters.findIndex(item => item.id === chapter.id) + 1}.jpg`
  const activeHistoryEntry = historyEntries.find(entry => entry.chapter === chapter.id)
  const connectedDocuments = libraryDocuments.filter(document =>
    document.relatedHistoryIds.includes(chapter.id) || !!activeHistoryEntry?.sourceIds.includes(document.id),
  )
  const progress = ((active + 1) / historyChapters.length) * 100
  const scrollToTimeline = () => timelineRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

  const selectChapter = useCallback((index: number, scroll = false) => {
    const next = (index + historyChapters.length) % historyChapters.length
    setActive(next)
    // Keep the interactive chapter panel in view. Scrolling to the placeholder
    // reading section below made Next appear to leave the chapter page.
    if (scroll) timelineRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }, [])

  // Library pages link to #history-section-<id>: open that chapter.
  useEffect(() => {
    const index = historyChapters.findIndex(item => window.location.hash === `#history-section-${item.id}`)
    if (index >= 0) selectChapter(index, true)
  }, [selectChapter])

  function moveLens(event: PointerEvent<HTMLDivElement>) {
    if (!dragRef.current || !artRef.current) return
    const rect = artRef.current.getBoundingClientRect()
    setLens({ x: Math.max(12, Math.min(88, ((event.clientX - rect.left) / rect.width) * 100)), y: Math.max(16, Math.min(84, ((event.clientY - rect.top) / rect.height) * 100)) })
  }
  function stopDrag() { dragRef.current = false; setIsDragging(false) }
  function handleLensKeys(event: React.KeyboardEvent<HTMLDivElement>) {
    const amount = event.shiftKey ? 5 : 2
    const map: Record<string, [number, number]> = { ArrowLeft: [-amount, 0], ArrowRight: [amount, 0], ArrowUp: [0, -amount], ArrowDown: [0, amount] }
    if (map[event.key]) { event.preventDefault(); setLens(v => ({ x: Math.max(12, Math.min(88, v.x + map[event.key][0])), y: Math.max(16, Math.min(84, v.y + map[event.key][1])) })) }
    if (event.key === '+' || event.key === '=') setZoom(v => Math.min(3, v + .2))
    if (event.key === '-') setZoom(v => Math.max(1.2, v - .2))
  }

  return <main className="history-page" lang={ta ? 'ta' : 'en'}>
    <header className="history-mast">
      <Link to="/" className="history-brand" aria-label={t('back')}><span aria-hidden="true"><svg viewBox="0 0 64 48" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round"><path d="M1 45h62M4 45l5-11h46l5 11M12 34l4-11h32l4 11M20 23l3-11h18l3 11M27 12V3h10v9"/></svg></span>E-Guide</Link>
      <nav aria-label={t('menu')}><Link to="/">{t('home')}</Link><span>{t('history')}</span><Link to="/library">{t('library')}</Link></nav>
      <div className="history-preferences"><LanguageSwitch /><span className="history-divider"/><TextSize /></div>
    </header>

    <section className="history-intro" aria-labelledby="history-title">
        <div className="history-intro-copy"><p className="history-eyebrow">{t('eyebrow')}</p><h1 id="history-title">{t('title')}</h1><p className="history-lede">{t('subtitle')}</p>
        <div className="history-intro-actions"><button className="history-primary" onClick={scrollToTimeline}>{t('begin')} <ArrowRight size={19}/></button><button className="history-outline" onClick={scrollToTimeline}>{t('timeline')}</button></div>
      </div>
      <HeroVideo/>
      <button className="history-skip" onClick={scrollToTimeline}>{t('skip')} <ArrowDown size={16}/></button>
    </section>

    <section ref={timelineRef} className="history-timeline" aria-label={t('progress')}>
      <div className="history-timeline-head"><p className="history-eyebrow">{ta ? 'நினைவுகளின் பாதை' : 'The archive, chapter by chapter'}</p><div className="history-progress-wrap"><span>{String(active + 1).padStart(2, '0')} / {String(historyChapters.length).padStart(2, '0')}</span><div className="history-progress" role="progressbar" aria-label={t('progress')} aria-valuemin={1} aria-valuemax={historyChapters.length} aria-valuenow={active + 1}><i style={{ width: `${progress}%` }}/></div></div></div>
      <div className="history-layout">
        <nav className="history-chapters" aria-label={ta ? 'அத்தியாயங்கள்' : 'History chapters'} onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowRight') { event.preventDefault(); selectChapter(active + 1) } if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') { event.preventDefault(); selectChapter(active - 1) } }}>
          {historyChapters.map((item, index) => <button key={item.id} aria-current={index === active ? 'step' : undefined} onClick={() => selectChapter(index, true)}><span>{String(index + 1).padStart(2, '0')}</span><span>{ta ? item.titleTa : item.titleEn}</span></button>)}
        </nav>

        <div className="history-story-column">
          <div className="history-art-frame" ref={artRef} onPointerDown={event => { dragRef.current = true; setIsDragging(true); event.currentTarget.setPointerCapture(event.pointerId); moveLens(event) }} onPointerMove={moveLens} onPointerUp={stopDrag} onPointerCancel={stopDrag} onKeyDown={handleLensKeys} tabIndex={0} role="group" aria-label={t('magnifier')}>
            <img className="history-art-photo" src={inscription} alt={ta ? 'திருக்கோயில் கல்வெட்டு' : 'Temple stone inscription'} draggable={false}/><div className="history-lens-zoom" style={{ clipPath: `circle(75px at ${lens.x}% ${lens.y}%)` }} aria-hidden="true"><img className="history-art-photo" src={inscription} alt="" draggable={false} style={{ transform: `scale(${zoom})`, transformOrigin: `${lens.x}% ${lens.y}%` }}/></div><div className={'history-lens-ring' + (isDragging ? ' dragging' : '')} style={{ left: `${lens.x}%`, top: `${lens.y}%` }} aria-hidden="true"><span/></div><span className="history-art-label">{ta ? 'திருக்கோயில் கல்வெட்டு' : 'Temple stone inscription'}</span>
          </div>
          <div className="history-visual-note"><Info size={16}/><span>{ta ? 'திருக்கோயிலின் கல்வெட்டு. பூதக்கண்ணாடியை நகர்த்தி எழுத்துகளைப் பெரிதாகப் பாருங்கள்.' : 'A stone inscription of the temple. Move the lens to see the carved letters up close.'}</span></div>
          <div className="history-lens-controls"><label htmlFor="history-zoom">{t('zoom')}</label><input id="history-zoom" type="range" min="1.2" max="3" step=".1" value={zoom} onChange={event => setZoom(+event.target.value)} /><button onClick={() => { setLens({ x: 62, y: 48 }); setZoom(1.8) }} aria-label={t('reset')}><RotateCcw size={17}/></button></div>
        </div>

      </div>

      <article className="history-chapter-copy" id="history-current-content" key={chapter.id}>
        <div className="history-chapter-count">{t('chapter')} {String(active + 1).padStart(2, '0')} {t('of')} {String(historyChapters.length).padStart(2, '0')}</div>
        <h2>{ta ? chapter.titleTa : chapter.titleEn}</h2>
        <span className="history-status">{t('status')}: {t('pending')}</span>
        {activeHistoryEntry ? <><p className="history-placeholder-title">{ta ? activeHistoryEntry.titleTa : activeHistoryEntry.titleEn}</p><p>{ta ? activeHistoryEntry.contentTa : activeHistoryEntry.contentEn}</p><p className="history-no-claim">{ta ? 'ஆதாரம்' : 'Source'}: {activeHistoryEntry.sourceIds.join(', ')}</p></> : <><p className="history-placeholder-title">{t('placeholder')}</p><p>{t('noHistory')}</p><p className="history-no-claim">{t('noClaim')}</p></>}
          {activeHistoryEntry?.photos && <div className="history-photos">{activeHistoryEntry.photos.map(photo => <figure key={photo.src}><a href={photo.src} target="_blank" rel="noreferrer"><img src={photo.src} alt={ta ? photo.captionTa : photo.captionEn} loading="lazy" /></a><figcaption>{ta ? photo.captionTa : photo.captionEn}</figcaption></figure>)}<p className="history-no-claim">{ta ? 'புகைப்படங்களின் காலமும் மூலமும் உறுதிப்படுத்தப்படவில்லை.' : 'The date and origin of these photographs are not confirmed.'}</p></div>}
        <div className="history-copy-actions"><button className="history-text-button" onClick={() => setSourcesOpen(true)}><BookOpen size={19}/>{t('sources')}</button><button className="history-text-button" aria-expanded={reading === chapter.id} onClick={() => setReading(reading === chapter.id ? null : chapter.id)}><BookOpen size={19}/>{t('original')}</button><ListenButton key={chapter.id + (ta ? 'ta' : 'en')} ta={ta} label={t('listen')} text={activeHistoryEntry ? (ta ? `${chapter.titleTa}.\n${activeHistoryEntry.titleTa}.\n${activeHistoryEntry.contentTa}` : `${chapter.titleEn}.\n${activeHistoryEntry.titleEn}.\n${activeHistoryEntry.contentEn}`) : t('noHistory')} onProblem={setNotice}/></div>
        {reading === chapter.id && <div className="history-original">{activeHistoryEntry?.originals ? activeHistoryEntry.originals.map(block => <blockquote key={block.source}>{(!ta && block.translation ? block.translation : block.paragraphs).map(text => <p key={text}>{text}</p>)}<cite>{!ta && block.translation ? 'D02 · English translation of a Tamil article (pending review)' : block.source}</cite></blockquote>) : <p>{chapter.id === 'photographs' ? (ta ? 'இந்த அத்தியாயத்திற்கு மூல உரை இல்லை.' : 'There is no original text for this chapter.') : (ta ? 'இந்த அத்தியாயத்தின் ஆதாரங்கள் ஒலிப்பதிவுகள்; அவை இன்னும் எழுத்தாக்கம் செய்யப்படவில்லை.' : 'The sources for this chapter are audio recordings, which have not been transcribed yet.')}</p>}</div>}
        <div className="history-related"><h3>{t('related')}</h3><p>{t('none')}</p></div>
        <div className="history-prev-next"><button onClick={() => selectChapter(active - 1, true)} aria-label={t('previous')}><ChevronLeft/> {ta ? 'முந்தையது' : 'Previous'}</button><button onClick={() => selectChapter(active + 1, true)} aria-label={t('next')}>{ta ? 'அடுத்தது' : 'Next'} <ChevronRight/></button></div>
      </article>

      <div className="history-bottom-tools"><button onClick={() => { setPage(active); setBookOpen(true) }}><BookOpen size={19}/>{t('book')}</button><div className="history-compare" aria-disabled="true"><span>{t('compare')}</span><p>{t('comparePending')}</p></div></div>

    </section>

    {notice && <div className="history-toast" role="status">{notice}<button onClick={() => setNotice('')} aria-label={t('close')}><X size={16}/></button></div>}

    {sourcesOpen && <div className="history-overlay" onKeyDown={event => { if (event.key === 'Escape') setSourcesOpen(false) }} onMouseDown={event => { if (event.target === event.currentTarget) setSourcesOpen(false) }}><section className="history-drawer" role="dialog" aria-modal="true" aria-labelledby="history-source-title"><button autoFocus className="history-close" onClick={() => setSourcesOpen(false)} aria-label={t('close')}><X/></button><p className="history-eyebrow">{ta ? chapter.titleTa : chapter.titleEn}</p><h2 id="history-source-title">{t('sourceTitle')}</h2>{connectedDocuments.length ? <ul className="history-source-list">{connectedDocuments.map(document => <li key={document.id}><Link to={`/library/${document.id}`} onClick={() => setSourcesOpen(false)}><span>{ta ? document.titleTa : document.titleEn}</span><small>{document.id}</small></Link></li>)}</ul> : <><p>{t('noSources')}</p><div className="history-source-empty"><Info size={20}/><span>{ta ? 'இந்த அத்தியாயத்துடன் இணைக்கப்பட்ட ஆய்வு செய்யப்பட்ட நூலகப் பதிவுகள் இல்லை.' : 'No reviewed library records are connected to this chapter yet.'}</span></div></>}</section></div>}

    {bookOpen && <div className="history-overlay history-book-overlay" onKeyDown={event => { if (event.key === 'Escape') setBookOpen(false) }}><section className="history-book-dialog" role="dialog" aria-modal="true" aria-labelledby="history-book-title"><header><div><p className="history-eyebrow">{t('bookTitle')}</p><h2 id="history-book-title">{ta ? historyChapters[page].titleTa : historyChapters[page].titleEn}</h2></div><button autoFocus className="history-close" onClick={() => setBookOpen(false)} aria-label={t('close')}><X/></button></header><div className="history-book-tools"><span>{t('page')} {String(page + 1).padStart(2, '0')}</span><TextSize /><button onClick={event => { const el = event.currentTarget.closest('.history-book-dialog'); if (el?.requestFullscreen) void el.requestFullscreen() }} aria-label={t('fullscreen')}><Expand/></button><button className={simple ? 'selected' : ''} onClick={() => setSimple(v => !v)}>{t('normal')}</button></div><div key={page} className={'history-book-page' + (simple ? ' simple' : '')}><span className="history-page-number">{String(page + 1).padStart(2, '0')}</span><p className="history-page-kicker">{entryFor(historyChapters[page].id) ? `${t('status')}: ${t('pending')}` : t('placeholder')}</p><h3>{ta ? historyChapters[page].titleTa : historyChapters[page].titleEn}</h3><p>{(ta ? entryFor(historyChapters[page].id)?.contentTa : entryFor(historyChapters[page].id)?.contentEn) ?? t('bookPending')}</p><p className="history-page-note">{entryFor(historyChapters[page].id)?.sourceIds.join(', ') ?? t('noClaim')}</p></div><footer><button onClick={() => setPage(v => (v + historyChapters.length - 1) % historyChapters.length)}><ChevronLeft/>{t('previous')}</button><button onClick={() => setPage(v => (v + 1) % historyChapters.length)}>{t('next')}<ChevronRight/></button></footer></section></div>}
  </main>
}
