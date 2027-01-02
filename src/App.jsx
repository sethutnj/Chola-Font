import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import logo from './assets/logo.png'
import logoTimes from './assets/logo-time.png'
import tree from './assets/banana-tree.png'
import treeLines from './assets/banana-lines.svg?url'
import figure from './assets/about-1.png'
import AboutPage from './AboutPage.jsx'
import ContactPage from './ContactPage.jsx'
import DownloadPage from './DownloadPage.jsx'
import CowElephant from './CowElephant.jsx'
import Emblems, { SealRow } from './Emblems.jsx'
import HangingLamp from './HangingLamp.jsx'
import Kolam, { Diamonds } from './Kolam.jsx'
import Lamp, { lampFor } from './Lamp.jsx'
import LearnPage from './LearnPage.jsx'
import MapPage from './MapPage.jsx'
import MarkPage from './MarkPage.jsx'
import DrawnImage from './DrawnImage.jsx'
import PracticePage from './PracticePage.jsx'
import PrivacyPage from './PrivacyPage.jsx'
import { aboutVisit, mayCount } from './counting.js'
import ScanPage from './ScanPage.jsx'
import TemplePage from './TemplePage.jsx'
import TypingPage from './TypingPage.jsx'
import { COUNTED, PAGES } from './pages.js'
import { text } from './texts.js'
import { ask, hasStore } from './temple/store.js'

// Most visitors do not load these
const AdminPage = lazy(() => import('./admin/AdminPage.jsx'))
const VolunteerPage = lazy(() => import('./volunteer/VolunteerPage.jsx'))

function readPage() {
  // The admin's panel keeps its own parts after the name, and the map the inscription a shared link leads to
  const name = window.location.hash.replace(/^#\/?/, '').replace(/^(admin|map)\/.*/, '$1')
  return PAGES.includes(name) ? name : 'home'
}

function usePage() {
  const [page, setPage] = useState(readPage)
  useEffect(() => {
    const update = () => setPage(readPage())
    // Phones open the keyboard only while a tap is being handled, so the typing
    // page is put up within the tap itself, not after the address has changed
    const tap = (event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      if (!event.target.closest?.('a[href="#/enter"]') || readPage() === 'enter') return
      event.preventDefault()
      flushSync(() => setPage('enter'))
      window.location.hash = '#/enter'
    }
    window.addEventListener('hashchange', update)
    document.addEventListener('click', tap)
    return () => {
      window.removeEventListener('hashchange', update)
      document.removeEventListener('click', tap)
    }
  }, [])
  return page
}

const LINKS = ['about', 'enter', 'learn', 'download', 'contact']

function Menu({ page }) {
  const nav = useRef(null)
  // The word pointed at, if any; else the mark rests under the page being read
  const [pointed, setPointed] = useState(null)
  const [place, setPlace] = useState(null)
  const target = pointed ?? page

  useLayoutEffect(() => {
    const measure = () => {
      const link = nav.current.querySelector(`[href="#/${target}"]`)
      // offsetWidth is 0 while the menu is hidden behind the keyboard
      if (!link) setPlace(null)
      else if (link.offsetWidth) setPlace({ left: link.offsetLeft, width: link.offsetWidth })
    }
    measure()
    const watch = new ResizeObserver(measure)
    nav.current.querySelectorAll('a').forEach((a) => watch.observe(a))
    watch.observe(nav.current)
    return () => watch.disconnect()
  }, [target])

  return (
    <nav className="menu" aria-label="பட்டியல்" ref={nav}>
      {LINKS.map((name) => [name, text(`menu.${name}`)]).map(([name, label]) => (
        <a
          key={name}
          className={`to-${name}`}
          aria-label={label}
          href={`#/${name}`}
          aria-current={page === name ? 'page' : undefined}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(name)}
          onPointerLeave={() => setPointed(null)}
          onFocus={(e) => e.target.matches(':focus-visible') && setPointed(name)}
          onBlur={() => setPointed(null)}
        >
          {/* On phones the icon stands for the word */}
          {name === 'download' && (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3v12M7 10.5l5 5 5-5M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
            </svg>
          )}
          <span>{label}</span>
        </a>
      ))}
      {place && <i className={`mark under-${target}`} style={place} aria-hidden="true" />}
      <Lamp />
      <a className="to-map" aria-label="கல்வெட்டு வரைபடம்" href="#/map" aria-current={page === 'map' ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21.5C7 15.5 5 12.7 5 9.5a7 7 0 0 1 14 0c0 3.2-2 6-7 12z" />
          <circle cx="12" cy="9.5" r="2.4" />
        </svg>
      </a>
      <a className="to-scan" aria-label="கல்வெட்டு வாசிக்க" href="#/scan" aria-current={page === 'scan' ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M3 12h18" />
        </svg>
      </a>
    </nav>
  )
}

/** Grows in from the top right corner, or mirrored from the left one */
function BananaTree({ side = '' }) {
  return (
    <div className={`tree ${side}`}>
      <img className="leaf" src={tree} alt="" />
      <img className="bunch" src={tree} alt="" />
      {/* With the lamp lit: the same tree as a gold line drawing, like the other pictures */}
      <img className="leaf lines" src={treeLines} alt="" />
      <img className="bunch lines" src={treeLines} alt="" />
    </div>
  )
}

function Home() {
  return (
    <>
      <BananaTree />
      <BananaTree side="left" />
      <Kolam />
      <HangingLamp />
      <CowElephant />
      <img className="figure" src={figure} alt="" />
      <div className="center">
        <h1 className="hero">
          <DrawnImage src={logo} times={logoTimes} seconds={5} dust alt="மதில்" />
          <Emblems />
        </h1>
        <p className="title welcome">{text('home.welcome')}</p>
        <div className="way-in">
          <a className="enter" href="#/enter">
            {text('home.enter')}
            <svg viewBox="0 0 32 24" aria-hidden="true">
              <path d="M2 12h27M20 4l9 8-9 8" />
            </svg>
          </a>
          <SealRow />
        </div>
      </div>
    </>
  )
}

export default function App() {
  const page = usePage()
  // The map, the admin's panel and the volunteers' page stand alone, without the menu
  const bare = ['map', 'admin', 'volunteer'].includes(page)
  // Where the map's back button leads: the page before, or home when the map was opened directly
  const walked = useRef([])
  useEffect(() => {
    if (walked.current.at(-1) !== page) walked.current.push(page)
  }, [page])
  const back = () => (walked.current.length > 1 ? history.back() : (window.location.hash = '#/'))
  // Before the page is painted, so the other light never flashes
  useLayoutEffect(() => lampFor(page), [page])
  // Counted in the site's own database, where there is one
  useEffect(() => {
    if (hasStore() && COUNTED.includes(page) && mayCount()) ask('views', 'POST', { page, ...aboutVisit() })
  }, [page])
  return (
    <main className="screen">
      {!bare && page !== 'home' && <Diamonds edge="top-edge" />}
      {/* The temple stands at the foot of the contact page, and the map fills its own */}
      {!bare && !['home', 'contact'].includes(page) && <Diamonds edge="foot-edge" />}
      {page !== 'home' && !bare && (
        <a className="logo" href="#/">
          <img src={logo} alt="மதில்" />
        </a>
      )}
      {page !== 'home' && !bare && <Menu page={page === 'practice' ? 'learn' : page} />}
      {page === 'home' && <Home />}
      {page === 'enter' && <TypingPage />}
      {page === 'learn' && <LearnPage />}
      {page === 'practice' && <PracticePage />}
      {page === 'about' && <AboutPage />}
      {page === 'download' && <DownloadPage />}
      {page === 'contact' && <ContactPage />}
      {page === 'privacy' && <PrivacyPage />}
      {page === 'scan' && <ScanPage />}
      {page === 'map' && <MapPage onBack={back} />}
      {page === 'mark' && <MarkPage />}
      {page === 'temple' && <TemplePage />}
      {page === 'admin' && (
        <Suspense>
          <AdminPage />
        </Suspense>
      )}
      {page === 'volunteer' && (
        <Suspense>
          <VolunteerPage />
        </Suspense>
      )}
    </main>
  )
}
