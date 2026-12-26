import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import logo from './assets/logo.png'
import logoTimes from './assets/logo-time.png'
import tree from './assets/banana-tree.png'
import treeLines from './assets/banana-lines.svg?url'
import tasc from './assets/tasc-logo.png'
import figure from './assets/about-1.png'
import AboutPage from './AboutPage.jsx'
import ContactPage from './ContactPage.jsx'
import DownloadPage from './DownloadPage.jsx'
import CowElephant from './CowElephant.jsx'
import Lamp from './Lamp.jsx'
import DrawnImage from './DrawnImage.jsx'
import TypingPage from './TypingPage.jsx'

const PAGES = ['enter', 'about', 'download', 'contact']

function readPage() {
  const name = window.location.hash.replace(/^#\/?/, '')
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

const LINKS = [
  ['about', 'அறிமுகம்'],
  ['enter', 'சோழர் எழுத்துரு'],
  ['contact', 'தொடர்பு'],
]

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
      {LINKS.map(([name, label]) => (
        <a
          key={name}
          href={`#/${name}`}
          aria-current={page === name ? 'page' : undefined}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(name)}
          onPointerLeave={() => setPointed(null)}
          onFocus={(e) => e.target.matches(':focus-visible') && setPointed(name)}
          onBlur={() => setPointed(null)}
        >
          {label}
        </a>
      ))}
      {place && <i className="mark" style={place} aria-hidden="true" />}
      <Lamp />
      <button type="button" className="search" aria-label="தேடல்">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5 21 21" />
        </svg>
      </button>
    </nav>
  )
}

function Home() {
  return (
    <>
      <img className="tasc" src={tasc} alt="தஞ்சாவூர் வானியல் மற்றும் அறிவியல் கழகம்" />
      <div className="tree">
        <img className="leaf" src={tree} alt="" />
        <img className="bunch" src={tree} alt="" />
        {/* With the lamp lit: the same tree as a gold line drawing, like the other pictures */}
        <img className="leaf lines" src={treeLines} alt="" />
        <img className="bunch lines" src={treeLines} alt="" />
      </div>
      <CowElephant />
      <img className="figure" src={figure} alt="" />
      <div className="center">
        <h1 className="hero">
          <DrawnImage src={logo} times={logoTimes} seconds={5} dust alt="மதில்" />
        </h1>
        <p className="title welcome">உங்களை அன்புடன் வரவேற்கிறோம்</p>
        <a className="enter" href="#/enter">
          உள்ளே செல்க
          <svg viewBox="0 0 32 24" aria-hidden="true">
            <path d="M2 12h27M20 4l9 8-9 8" />
          </svg>
        </a>
      </div>
    </>
  )
}

export default function App() {
  const page = usePage()
  return (
    <main className="screen">
      {page !== 'home' && (
        <a className="logo" href="#/">
          <img src={logo} alt="மதில்" />
        </a>
      )}
      {page !== 'home' && <Menu page={page} />}
      {page === 'home' && <Home />}
      {page === 'enter' && <TypingPage />}
      {page === 'about' && <AboutPage />}
      {page === 'download' && <DownloadPage />}
      {page === 'contact' && <ContactPage />}
    </main>
  )
}
