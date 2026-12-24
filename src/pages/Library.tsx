import { useMemo, useRef, useState, useLayoutEffect } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowUpRight, AudioLines, Bookmark, BookOpen, ChevronLeft, ChevronRight, Download, ExternalLink, Expand, FileText, Grid2X2, Info, List, Minus, Plus, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { LanguageSwitch } from '../components/ui/LanguageSwitch'
import { useReducedMotion } from '../accessibility/motion'
import { useRendering } from '../state/rendering'
import { BookshelfScene } from '../components/library/BookshelfScene'
import { demoShelfObjects, documentSearchText, libraryCategories, libraryDocuments, type LibraryCategory, type LibraryDocument, type LibraryLanguage } from '../content/library'
import '../styles/library.css'

type View = 'bookshelf' | 'grid' | 'list'
type LanguageFilter = 'all' | LibraryLanguage
const useMobile = () => window.matchMedia('(max-width: 720px)').matches

const words = {
  en: {
    home: 'Home', history: 'History', library: 'Library', language: 'Language', title: 'Digital Heritage Library', subtitle: 'A reading room for reviewed records, research and memories connected with Tiruchengode.', collection: 'The archive is being prepared', search: 'Search titles, authors, categories, keywords or record ID', all: 'All', books: 'Books', research: 'Research articles', journals: 'Journals', historic: 'Historical documents', inscriptions: 'Inscriptions', literature: 'Literature', photos: 'Photographs', papers: 'Newspapers', audio: 'Audio recordings', sites: 'Website references', allLanguages: 'All languages', tamil: 'Tamil', english: 'English', bilingual: 'Bilingual', sort: 'Sort', titleSort: 'Title', authorSort: 'Author', yearSort: 'Publication year', clear: 'Clear filters', noResults: 'No verified documents are available in this collection yet.', noSearch: 'No records match these filters.', pendingExplain: 'The research catalogue is empty in this workspace. No source documents were imported or modified.', demoNotice: 'Development shelf objects only · no verified documents', chooseDemo: 'Select a sample shelf object', demoObject: 'Development shelf object', demoDescription: 'This is a visual placeholder for the bookshelf interaction. It is not a book, citation, historical source, or library record.', close: 'Close', shelves: '3D Bookshelf', grid: 'Grid View', list: 'List View', simple: 'Simple View', simpleNote: 'The shelf is shown in a lightweight view for this device or motion preference.', category: 'Category', record: 'Record', count: 'records', source: 'Source', status: 'Verification', pending: 'Pending review', verified: 'Verified', disputed: 'Disputed', detailMissing: 'This library record is not available.', backLibrary: 'Return to Library', author: 'Author', year: 'Publication year', languageLabel: 'Language', description: 'Description', formats: 'Available formats', read: 'Read document', original: 'View original source', listen: 'Listen', citation: 'Copy citation', copied: 'Citation copied', copyFailed: 'Could not copy citation in this browser.', bookmark: 'Bookmark', bookmarked: 'Saved bookmark', removeBookmark: 'Remove bookmark', related: 'Related history', noRelated: 'No linked history chapters.', rights: 'Copyright status', restricted: 'Redistribution restricted', unknown: 'Rights not recorded', permitted: 'Redistribution permitted', reader: 'Document reader', page: 'Page', zoom: 'Zoom', fit: 'Fit width', fullscreen: 'Fullscreen', prev: 'Previous page', next: 'Next page', pageCount: 'of', nativePdf: 'This PDF opens in the browser’s built-in viewer, which provides its own text search and page tools.', noFile: 'No authorized document file is attached.', photo: 'Photograph', photographer: 'Photographer', date: 'Verified date', noPhoto: 'No verified archive photographs are available.', transcript: 'Transcript', speed: 'Playback speed', rewind: 'Back 10 seconds', forward: 'Forward 10 seconds', noTranscript: 'No reviewed transcript is attached.', fullscreenImage: 'Expand image', label: 'Primary navigation', demoMarker: 'SAMPLE · NOT A DOCUMENT', document: 'document', pageSize: 'Text size', decrease: 'Decrease text size', increase: 'Increase text size',
  },
  ta: {
    home: 'முகப்பு', history: 'வரலாறு', library: 'நூலகம்', language: 'மொழி', title: 'மின்னணு மரபு நூலகம்', subtitle: 'திருச்செங்கோடு தொடர்புடைய ஆய்வு செய்யப்பட்ட பதிவுகள், ஆய்வுகள், நினைவுகளுக்கான வாசிப்பு அறை.', collection: 'களஞ்சியம் தயாராகி வருகிறது', search: 'தலைப்பு, ஆசிரியர், வகை, குறிச்சொற்கள் அல்லது பதிவு எண்ணைத் தேடுக', all: 'அனைத்தும்', books: 'நூல்கள்', research: 'ஆய்வுக் கட்டுரைகள்', journals: 'இதழ்கள்', historic: 'வரலாற்று ஆவணங்கள்', inscriptions: 'கல்வெட்டுகள்', literature: 'இலக்கியம்', photos: 'புகைப்படங்கள்', papers: 'செய்தித்தாள்கள்', audio: 'ஒலிப்பதிவுகள்', sites: 'இணையக் குறிப்புகள்', allLanguages: 'அனைத்து மொழிகளும்', tamil: 'தமிழ்', english: 'ஆங்கிலம்', bilingual: 'இருமொழி', sort: 'வரிசைப்படுத்து', titleSort: 'தலைப்பு', authorSort: 'ஆசிரியர்', yearSort: 'வெளியீட்டு ஆண்டு', clear: 'வடிகட்டிகளை நீக்கு', noResults: 'இந்தத் தொகுப்பில் சரிபார்க்கப்பட்ட ஆவணங்கள் இன்னும் இல்லை.', noSearch: 'இந்த வடிகட்டிகளுக்குப் பொருந்தும் பதிவு இல்லை.', pendingExplain: 'இந்தப் பணியிடத்தில் ஆய்வுத் தரவுகள் இன்னும் சேர்க்கப்படவில்லை. மூல ஆவணங்கள் பதிவிறக்கப்படவோ மாற்றப்படவோ இல்லை.', demoNotice: 'மேம்பாட்டுக்கான அலமாரி மாதிரிகள் மட்டும் · சரிபார்க்கப்பட்ட ஆவணங்கள் இல்லை', chooseDemo: 'அலமாரி மாதிரியைத் தேர்ந்தெடுக்கவும்', demoObject: 'அலமாரி காட்சிக்கான மாதிரி', demoDescription: 'இது அலமாரி செயல்பாட்டைக் காட்டும் காட்சி மாதிரி. இது நூலோ, மேற்கோளோ, வரலாற்று ஆதாரமோ, நூலகப் பதிவோ அல்ல.', close: 'மூடு', shelves: 'முப்பரிமாண அலமாரி', grid: 'கட்டக் காட்சி', list: 'பட்டியல் காட்சி', simple: 'எளிய காட்சி', simpleNote: 'இந்தச் சாதனம் அல்லது இயக்க விருப்பத்திற்காக இலகுவான அலமாரிக் காட்சி காட்டப்படுகிறது.', category: 'வகை', record: 'பதிவு', count: 'பதிவுகள்', source: 'ஆதாரம்', status: 'சரிபார்ப்பு', pending: 'ஆய்வு நிலுவையில்', verified: 'சரிபார்க்கப்பட்டது', disputed: 'கருத்து வேறுபாடு', detailMissing: 'இந்த நூலகப் பதிவு கிடைக்கவில்லை.', backLibrary: 'நூலகத்திற்குத் திரும்பு', author: 'ஆசிரியர்', year: 'வெளியீட்டு ஆண்டு', languageLabel: 'மொழி', description: 'விளக்கம்', formats: 'கிடைக்கும் வடிவங்கள்', read: 'ஆவணத்தைப் படிக்க', original: 'மூல ஆதாரத்தைக் காண', listen: 'கேட்க', citation: 'மேற்கோளை நகலெடு', copied: 'மேற்கோள் நகலெடுக்கப்பட்டது', copyFailed: 'இந்த உலாவியில் மேற்கோளை நகலெடுக்க முடியவில்லை.', bookmark: 'சேமி', bookmarked: 'சேமிக்கப்பட்டது', removeBookmark: 'சேமிப்பை நீக்கு', related: 'தொடர்புடைய வரலாறு', noRelated: 'இணைக்கப்பட்ட வரலாற்று அத்தியாயங்கள் இல்லை.', rights: 'பதிப்புரிமை நிலை', restricted: 'மீள்பகிர்வு கட்டுப்படுத்தப்பட்டுள்ளது', unknown: 'உரிமை விவரம் பதிவு செய்யப்படவில்லை', permitted: 'மீள்பகிர்வுக்கு அனுமதி உள்ளது', reader: 'ஆவண வாசிப்பான்', page: 'பக்கம்', zoom: 'அளவு', fit: 'அகலத்திற்குப் பொருத்து', fullscreen: 'முழுத்திரை', prev: 'முந்தைய பக்கம்', next: 'அடுத்த பக்கம்', pageCount: '/', nativePdf: 'இந்த PDF உலாவியின் உள்ளமைந்த வாசிப்பானில் திறக்கும்; அதில் உரைத் தேடலும் பக்கக் கருவிகளும் உள்ளன.', noFile: 'அனுமதிக்கப்பட்ட ஆவணக் கோப்பு இணைக்கப்படவில்லை.', photo: 'புகைப்படம்', photographer: 'புகைப்படக் கலைஞர்', date: 'சரிபார்க்கப்பட்ட நாள்', noPhoto: 'சரிபார்க்கப்பட்ட காப்பகப் புகைப்படங்கள் இல்லை.', transcript: 'எழுத்துப் பதிவு', speed: 'இயக்க வேகம்', rewind: '10 வினாடிகள் பின்னோக்கு', forward: '10 வினாடிகள் முன்னோக்கு', noTranscript: 'ஆய்வு செய்யப்பட்ட எழுத்துப் பதிவு இணைக்கப்படவில்லை.', fullscreenImage: 'படத்தை விரிவாக்கு', label: 'முதன்மை வழிசெலுத்தல்', demoMarker: 'மாதிரி · ஆவணம் அல்ல', document: 'ஆவணம்', pageSize: 'எழுத்தளவு', decrease: 'எழுத்தைக் குறை', increase: 'எழுத்தைக் கூட்டு',
  },
}

const categoryText: Record<LibraryCategory, keyof typeof words.en> = {
  books: 'books', 'research-articles': 'research', journals: 'journals', 'historical-documents': 'historic', inscriptions: 'inscriptions', literature: 'literature', photographs: 'photos', newspapers: 'papers', 'audio-recordings': 'audio', 'website-references': 'sites',
}

function LibraryHeader({ ta }: { ta: boolean }) {
  const t = (key: keyof typeof words.en) => words[ta ? 'ta' : 'en'][key]
  return <header className="library-header"><Link to="/" className="library-brand" aria-label={t('home')}><span aria-hidden="true"><svg viewBox="0 0 64 48" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round"><path d="M1 45h62M4 45l5-11h46l5 11M12 34l4-11h32l4 11M20 23l3-11h18l3 11M27 12V3h10v9"/></svg></span>E-Guide</Link><nav aria-label={t('label')}><Link to="/">{t('home')}</Link><Link to="/history">{t('history')}</Link><span aria-current="page">{t('library')}</span></nav><LanguageSwitch/></header>
}

function BookshopIllustration({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  return <div className="library-simple-shelf" aria-label="Lightweight interactive demo bookshelf"><div className="library-simple-lights"/><div className="library-simple-row">{Array.from({ length: 3 }, (_, index) => { const item = demoShelfObjects[index]; return <button key={item.id} className={'library-simple-book ' + (selected === item.id ? 'selected' : '')} style={{ '--book-color': item.color, '--book-edge': item.edge, '--book-tilt': `${item.tilt}rad`, height: `${76 + index * 13}px` } as React.CSSProperties} onClick={() => onSelect(item.id)} aria-pressed={selected === item.id}><span>DEMO</span><small>NOT A DOCUMENT</small></button> })}</div><div className="library-simple-plank"/><div className="library-simple-row lower">{demoShelfObjects.slice(3).map((item, index) => <button key={item.id} className={'library-simple-book ' + (selected === item.id ? 'selected' : '')} style={{ '--book-color': item.color, '--book-edge': item.edge, '--book-tilt': `${item.tilt}rad`, height: `${90 + index * 9}px` } as React.CSSProperties} onClick={() => onSelect(item.id)} aria-pressed={selected === item.id}><span>DEMO</span><small>NOT A DOCUMENT</small></button>)}</div><div className="library-simple-plank bottom"/></div>
}

function EmptyResults({ ta, hasFilters, onClear }: { ta: boolean; hasFilters: boolean; onClear: () => void }) {
  const t = (key: keyof typeof words.en) => words[ta ? 'ta' : 'en'][key]
  return <div className="library-empty"><div className="library-empty-mark"><FileText size={27}/></div><h3>{t(hasFilters ? 'noSearch' : 'noResults')}</h3><p>{t('pendingExplain')}</p>{hasFilters && <button onClick={onClear}>{t('clear')}</button>}</div>
}

function AudioControls({ document, ta, t }: { document: LibraryDocument; ta: boolean; t: (key: keyof typeof words.en) => string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [speed, setSpeed] = useState(1)
  if (!document.fileUrl || !document.availableFormats.includes('audio')) return null
  return <section className="library-audio"><h3><AudioLines size={20}/>{t('listen')}</h3><audio ref={audio} controls preload="none" src={document.fileUrl}/><div className="library-audio-actions"><button onClick={() => { if (audio.current) audio.current.currentTime = Math.max(0, audio.current.currentTime - 10) }} aria-label={t('rewind')}><ChevronLeft/>10s</button><label>{t('speed')}<select value={speed} onChange={event => { const next = +event.target.value; setSpeed(next); if (audio.current) audio.current.playbackRate = next }}><option value={0.75}>0.75×</option><option value={1}>1×</option><option value={1.25}>1.25×</option><option value={1.5}>1.5×</option></select></label><button onClick={() => { if (audio.current) audio.current.currentTime = Math.min(audio.current.duration || Infinity, audio.current.currentTime + 10) }} aria-label={t('forward')}>10s<ChevronRight/></button></div><h4>{t('transcript')}</h4><p>{(ta ? document.transcriptTa : document.transcriptEn) || t('noTranscript')}</p></section>
}

function PdfReader({ document, ta, t, close }: { document: LibraryDocument; ta: boolean; t: (key: keyof typeof words.en) => string; close: () => void }) {
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(100)
  const reader = useRef<HTMLElement>(null)
  const max = document.pageCount && document.pageCount > 0 ? document.pageCount : 999
  const src = `${document.fileUrl}#page=${page}&zoom=${zoom}`
  return <div className="library-reader-shade" onMouseDown={event => { if (event.target === event.currentTarget) close() }}><section ref={reader} className="library-reader" role="dialog" aria-modal="true" aria-labelledby="reader-title"><header><h2 id="reader-title">{t('reader')} · {ta ? document.titleTa : document.titleEn}</h2><button onClick={close} aria-label={t('close')}><X/></button></header><div className="library-reader-tools"><div className="library-reader-pages"><button disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} aria-label={t('prev')}><ChevronLeft/></button><label>{t('page')} <input type="number" min="1" max={document.pageCount} value={page} onChange={event => setPage(Math.max(1, Math.min(max, Number(event.target.value) || 1)))}/>{document.pageCount ? `${t('pageCount')} ${document.pageCount}` : ''}</label><button disabled={!!document.pageCount && page >= document.pageCount} onClick={() => setPage(value => Math.min(max, value + 1))} aria-label={t('next')}><ChevronRight/></button></div><button onClick={() => setZoom(value => Math.max(50, value - 10))} aria-label={t('zoom') + ' −'}><Minus/></button><span>{zoom}%</span><button onClick={() => setZoom(value => Math.min(180, value + 10))} aria-label={t('zoom') + ' +'}><Plus/></button><button onClick={() => setZoom(100)}>{t('fit')}</button><button onClick={() => { if (reader.current?.requestFullscreen) void reader.current.requestFullscreen() }} aria-label={t('fullscreen')}><Expand/></button></div><div className="library-reader-notice"><Info size={17}/>{t('nativePdf')}</div><iframe title={ta ? document.titleTa : document.titleEn} src={src}/></section></div>
}

export function Library() {
  const { i18n } = useTranslation()
  const ta = i18n.language.startsWith('ta')
  const t = (key: keyof typeof words.en) => words[ta ? 'ta' : 'en'][key]
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const webgl = useRendering(state => state.available)
  const mobile = useMobile()
  const [simple, setSimple] = useState(false)
  const [selectedDemo, setSelectedDemo] = useState<string | null>(null)
  const query = params.get('q') || ''
  const category = params.get('category') || 'all'
  const language = (params.get('language') || 'all') as LanguageFilter
  const sort = params.get('sort') || 'title'
  const view = (params.get('view') || 'bookshelf') as View

  useLayoutEffect(() => {
    const state = location.state as { restoreScrollY?: number } | null
    if (typeof state?.restoreScrollY === 'number') window.scrollTo({ top: state.restoreScrollY, behavior: 'instant' })
  }, [location.state])

  const setParam = (name: string, value: string) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'all' || (name === 'view' && value === 'bookshelf') || (name === 'sort' && value === 'title')) next.delete(name)
    else next.set(name, value)
    setParams(next, { replace: true })
  }
  const clear = () => setParams(new URLSearchParams(), { replace: true })
  const filtered = useMemo(() => {
    const matching = libraryDocuments.filter(document => {
      const matchesQuery = !query.trim() || documentSearchText(document).includes(query.trim().toLocaleLowerCase())
      const matchesCategory = category === 'all' || document.category === category
      const matchesLanguage = language === 'all' || document.language === language
      return matchesQuery && matchesCategory && matchesLanguage
    })
    return matching.sort((a, b) => {
      if (sort === 'author') return (a.author || '').localeCompare(b.author || '')
      if (sort === 'year') return (b.publicationYear || 0) - (a.publicationYear || 0)
      return (ta ? a.titleTa : a.titleEn).localeCompare(ta ? b.titleTa : b.titleEn)
    })
  }, [category, language, query, sort, ta])
  const hasFilters = !!query || category !== 'all' || language !== 'all'
  const openDocument = (id: string) => navigate(`/library/${encodeURIComponent(id)}`, { state: { returnTo: `${location.pathname}${location.search}`, restoreScrollY: window.scrollY } })

  return <main className="library-page" lang={ta ? 'ta' : 'en'}>
    <LibraryHeader ta={ta}/>
    <section className="library-intro"><div className="library-intro-copy"><p className="library-eyebrow">{ta ? 'திருச்செங்கோடு · ஆவணக் களஞ்சியம்' : 'Tiruchengode · The reading room'}</p><h1>{t('title')}</h1><p>{t('subtitle')}</p></div><div className="library-intro-orbit" aria-hidden="true"><BookOpen/><span/><i/></div></section>

    <section className="library-main" aria-label={t('library')}>
      <div className="library-toolbar"><label className="library-search"><Search size={20}/><input type="search" value={query} onChange={event => setParam('q', event.target.value)} placeholder={t('search')} aria-label={t('search')}/>{query && <button onClick={() => setParam('q', '')} aria-label={t('clear')}><X size={17}/></button>}</label><div className="library-selects"><label><SlidersHorizontal size={17}/><span className="sr-only">{t('category')}</span><select aria-label={t('category')} value={category} onChange={event => setParam('category', event.target.value)}><option value="all">{t('all')}</option>{libraryCategories.map(item => <option key={item} value={item}>{t(categoryText[item])}</option>)}</select></label><label><span className="sr-only">{t('languageLabel')}</span><select aria-label={t('languageLabel')} value={language} onChange={event => setParam('language', event.target.value)}><option value="all">{t('allLanguages')}</option><option value="tamil">{t('tamil')}</option><option value="english">{t('english')}</option><option value="bilingual">{t('bilingual')}</option></select></label><label><span className="sr-only">{t('sort')}</span><select aria-label={t('sort')} value={sort} onChange={event => setParam('sort', event.target.value)}><option value="title">{t('titleSort')}</option><option value="author">{t('authorSort')}</option><option value="year">{t('yearSort')}</option></select></label></div>
        {hasFilters && <button className="library-clear" onClick={clear}>{t('clear')}</button>}
      </div>

      <div className="library-collection-head"><div><p className="library-eyebrow">{t('collection')}</p><span>{filtered.length} {t('count')}</span></div><div className="library-view-switch" role="group" aria-label={ta ? 'காட்சி வகை' : 'Library view'}>{([['bookshelf', t('shelves'), BookOpen], ['grid', t('grid'), Grid2X2], ['list', t('list'), List]] as const).map(([id, label, Icon]) => <button key={id} aria-pressed={view === id} onClick={() => { setParam('view', id); setSelectedDemo(null) }}><Icon size={16}/>{label}</button>)}<button className={simple ? 'simple-active' : ''} aria-pressed={simple} onClick={() => setSimple(value => !value)}><Sparkles size={16}/>{t('simple')}</button></div></div>

      {!filtered.length ? <>
        {view === 'bookshelf' && !hasFilters && <><div className="library-shelf-stage"><div className="library-stage-light"/><p className="library-demo-tag"><Sparkles size={16}/>{t('demoNotice')}</p>{mobile || reduced || simple || !webgl ? <BookshopIllustration selected={selectedDemo} onSelect={setSelectedDemo}/> : <BookshelfScene selected={selectedDemo} onSelect={setSelectedDemo}/>}<div className="library-shelf-instruction">{t('chooseDemo')}</div>{selectedDemo && <div className="library-demo-detail"><div><span>{t('demoObject')}</span><p>{t('demoDescription')}</p></div><button onClick={() => setSelectedDemo(null)} aria-label={t('close')}><X/></button></div>}</div><div className="library-shelf-keyboard" role="group" aria-label={t('chooseDemo')}>{demoShelfObjects.map((item, index) => <button key={item.id} aria-pressed={selectedDemo === item.id} onFocus={() => setSelectedDemo(item.id)} onClick={() => setSelectedDemo(item.id)}><span style={{ backgroundColor: item.color }}/>{ta ? `மாதிரி ${index + 1}` : `Sample ${index + 1}`}</button>)}</div></>}
        {view !== 'bookshelf' || hasFilters ? <EmptyResults ta={ta} hasFilters={hasFilters} onClear={clear}/> : <div className="library-empty library-empty-inline"><div className="library-empty-mark"><FileText size={25}/></div><h3>{t('noResults')}</h3><p>{t('pendingExplain')}</p></div>}
      </> : <div className={`library-results ${view === 'list' ? 'is-list' : 'is-grid'}`}>{filtered.map(document => <button key={document.id} className="library-record" onClick={() => openDocument(document.id)}><span className="library-record-cover" style={document.coverImage ? { backgroundImage: `url(${document.coverImage})` } : undefined}><FileText/><small>{document.id}</small></span><span className="library-record-info"><span className="library-record-category">{t(categoryText[document.category])}</span><strong>{ta ? document.titleTa : document.titleEn}</strong><small>{document.author || '—'}{document.publicationYear ? ` · ${document.publicationYear}` : ''}</small><span className="library-record-status">{document.verificationStatus === 'verified' ? t('verified') : document.verificationStatus === 'disputed' ? t('disputed') : t('pending')}</span></span><ArrowUpRight className="library-record-arrow"/></button>)}</div>}

      <div className="library-note"><Info size={17}/><p>{t('pendingExplain')}</p></div>
    </section>
    <footer className="library-footer"><Link to="/history"><ArrowLeft size={16}/>{t('history')}</Link><span>© E-Guide · {ta ? 'திருச்செங்கோடு' : 'Tiruchengode'}</span></footer>
  </main>
}

export function LibraryDetail() {
  const { documentId } = useParams()
  const { i18n } = useTranslation()
  const ta = i18n.language.startsWith('ta')
  const t = (key: keyof typeof words.en) => words[ta ? 'ta' : 'en'][key]
  const location = useLocation()
  const navigate = useNavigate()
  const document = libraryDocuments.find(item => item.id === documentId)
  const [reading, setReading] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('eguide-library-bookmarks') || '[]') as string[] } catch { return [] }
  })
  const [textScale, setTextScale] = useState(1)
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo || '/library'
  const restoreScrollY = (location.state as { restoreScrollY?: number } | null)?.restoreScrollY || 0
  const back = () => navigate(returnTo, { state: { restoreScrollY } })
  const copyCitation = async () => {
    if (!document) return
    const citation = [document.author, ta ? document.titleTa : document.titleEn, document.publicationYear, document.id].filter(Boolean).join('. ')
    try { await navigator.clipboard.writeText(citation); setNotice(t('copied')) } catch { setNotice(t('copyFailed')) }
  }
  const toggleBookmark = () => {
    if (!document) return
    const next = bookmarks.includes(document.id) ? bookmarks.filter(id => id !== document.id) : [...bookmarks, document.id]
    setBookmarks(next)
    try { localStorage.setItem('eguide-library-bookmarks', JSON.stringify(next)) } catch { setNotice(t('copyFailed')) }
  }

  if (!document) return <main className="library-page library-detail-page" lang={ta ? 'ta' : 'en'}><LibraryHeader ta={ta}/><section className="library-missing"><div className="library-empty-mark"><FileText size={28}/></div><p className="library-eyebrow">{t('record')} · {documentId}</p><h1>{t('detailMissing')}</h1><p>{t('pendingExplain')}</p><Link to={returnTo} state={{ restoreScrollY }}><ArrowLeft size={18}/>{t('backLibrary')}</Link></section></main>

  const bookmarked = bookmarks.includes(document.id)
  const title = ta ? document.titleTa : document.titleEn
  const downloadable = document.fileUrl && ['public-domain', 'permission-granted'].includes(document.copyrightStatus)
  const relatedChapters = document.relatedHistoryIds

  return <main className="library-page library-detail-page" lang={ta ? 'ta' : 'en'} style={{ '--library-text-scale': textScale } as React.CSSProperties}>
    <LibraryHeader ta={ta}/><div className="library-detail-back"><button onClick={back}><ArrowLeft size={18}/>{t('backLibrary')}</button><div className="library-text-control"><span>{t('pageSize')}</span><button onClick={() => setTextScale(value => Math.max(.85, value - .1))} aria-label={t('decrease')}><Minus/></button><button onClick={() => setTextScale(value => Math.min(1.35, value + .1))} aria-label={t('increase')}><Plus/></button></div></div>
    <article className="library-detail"><section className="library-detail-cover"><div className="library-detail-cover-inner">{document.coverImage ? <img src={document.coverImage} alt={title} onClick={() => document.category === 'photographs' && setPhotoOpen(true)}/> : <><FileText size={42}/><span>{categoryText[document.category]}</span></>}<small>{document.id}</small></div><span className="library-record-status">{document.verificationStatus === 'verified' ? t('verified') : document.verificationStatus === 'disputed' ? t('disputed') : t('pending')}</span></section>
      <section className="library-detail-copy"><p className="library-eyebrow">{t(categoryText[document.category])} · {t('record')} {document.id}</p><h1>{document.originalTitle || title}</h1>{document.originalTitle && <p className="library-detail-translation">{title}</p>}
        <dl className="library-metadata">{document.author && <div><dt>{t('author')}</dt><dd>{document.author}</dd></div>}{document.publicationYear && <div><dt>{t('year')}</dt><dd>{document.publicationYear}</dd></div>}<div><dt>{t('languageLabel')}</dt><dd>{t(document.language)}</dd></div><div><dt>{t('status')}</dt><dd>{document.verificationStatus === 'verified' ? t('verified') : document.verificationStatus === 'disputed' ? t('disputed') : t('pending')}</dd></div></dl>
        <h2>{t('description')}</h2><p className="library-detail-description">{ta ? document.descriptionTa : document.descriptionEn}</p>
        <div className="library-detail-actions">{document.fileUrl && document.availableFormats.includes('pdf') && <button className="library-action-primary" onClick={() => setReading(true)}><BookOpen/>{t('read')}</button>}{document.externalSourceUrl && <a className="library-action-secondary" href={document.externalSourceUrl} target="_blank" rel="noreferrer"><ExternalLink/>{t('original')}</a>}{document.availableFormats.includes('audio') && document.fileUrl && <span className="library-audio-inline"><AudioControls document={document} ta={ta} t={t}/></span>}<button className="library-action-secondary" onClick={copyCitation}><FileText/>{t('citation')}</button><button className="library-action-secondary" onClick={toggleBookmark}><Bookmark fill={bookmarked ? 'currentColor' : 'none'}/>{bookmarked ? t('removeBookmark') : t('bookmark')}</button>{downloadable && <a className="library-action-secondary" href={document.fileUrl} download><Download/>{ta ? 'பதிவிறக்கு' : 'Download'}</a>}</div>
        {notice && <p className="library-detail-notice" role="status">{notice}</p>}
        <div className="library-rights"><span>{t('rights')}</span><p>{document.copyrightStatus === 'public-domain' || document.copyrightStatus === 'permission-granted' ? t('permitted') : document.copyrightStatus === 'restricted' ? t('restricted') : t('unknown')}</p></div>
        <section className="library-related"><h2>{t('related')}</h2>{relatedChapters.length ? <ul>{relatedChapters.map(id => <li key={id}><Link to={`/history#history-section-${encodeURIComponent(id)}`}>{id}</Link></li>)}</ul> : <p>{t('noRelated')}</p>}</section>
      </section>
    </article>
    {document.category === 'photographs' && !document.coverImage && <section className="library-no-media"><h2>{t('photo')}</h2><p>{t('noPhoto')}</p></section>}
    {document.category === 'audio-recordings' && <section className="library-no-media"><h2>{t('listen')}</h2><p>{document.transcriptEn || document.transcriptTa || t('noTranscript')}</p></section>}
    {document.fileUrl && document.availableFormats.includes('pdf') && reading && <PdfReader document={document} ta={ta} t={t} close={() => setReading(false)}/>}
    {document.category === 'photographs' && document.coverImage && photoOpen && <div className="library-photo-shade" onMouseDown={event => { if (event.target === event.currentTarget) setPhotoOpen(false) }}><div className="library-photo-viewer" role="dialog" aria-modal="true" aria-label={t('photo')}><button onClick={() => setPhotoOpen(false)} aria-label={t('close')}><X/></button><img src={document.coverImage} alt={document.imageCaption || title}/><p>{document.imageCaption || title}</p>{document.photographer && <small>{t('photographer')}: {document.photographer}</small>}{document.verifiedDate && <small>{t('date')}: {document.verifiedDate}</small>}</div></div>}
  </main>
}
