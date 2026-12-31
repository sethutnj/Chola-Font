import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Full } from './temple/Full.jsx'
import LiveMap from './temple/LiveMap.jsx'
import SearchPlace from './temple/SearchPlace.jsx'
import { loadGround } from './temple/ground.js'
import { VAGUE, distances, follow, metres } from './temple/near.js'
import { readPlaces } from './temple/store.js'
import { useTypingFit } from './useTypingFit.js'

// The heart of the Chola land, where the map opens
const TEMPLE = [10.7828, 79.1318]
const CLOSE = 18

const CITIES = [
  ['தஞ்சாவூர்', 'இராசராசனின் தலைநகர்', [10.786, 79.1381]],
  ['கங்கைகொண்ட சோழபுரம்', 'இராசேந்திரனின் தலைநகர்', [11.2062, 79.4503]],
  ['தாராசுரம்', 'ஐராவதேஸ்வரர் கோயில்', [10.9514, 79.3569]],
  ['கும்பகோணம்', 'கோவில் நகரம்', [10.9604, 79.3821]],
  ['திருவாரூர்', 'தியாகராஜர் கோயில்', [10.7667, 79.6352]],
  ['நாகப்பட்டினம்', 'சோழர் துறைமுகம்', [10.7672, 79.8449]],
  ['சிதம்பரம்', 'நடராசர் கோயில்', [11.3995, 79.6909]],
].map(([name, about, at]) => ({ name, about, at }))

const ICONS = {
  stone: 'M6 21V8a6 6 0 0 1 12 0v13M4 21h16M9 10h6M9 13.5h6M9 17h4',
  temple: 'M4 21h16M5.5 21l2-7h9l2 7M8.5 14l1.3-5h4.4l1.3 5M10.5 9V5.5h3V9M12 5.5V3M10.5 21v-3.5h3V21',
  city: 'M4 21V11l4-3 4 3v10M12 21V7l4-3 4 3v14M3 21h18M7 13.5h2M7 17h2M15 10h2M15 14h2M15 18h2',
  here: 'M12 3v3M12 18v3M3 12h3M18 12h3M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z',
}
const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
)

const SEE = 'வரைபடத்தில் காண்க'
const KINDS = { stone: 'கல்வெட்டு', temple: 'கோவில்' }
const TABS = [
  ['stone', 'கல்வெட்டுகள்'],
  ['temple', 'கோவில்கள்'],
  ['city', 'சோழர் நகரங்கள்'],
]

/** Every kept inscription as a point on a map over the whole page, with the temples and towns around it */
export default function MapPage({ onRead }) {
  const [places, setPlaces] = useState([])
  const [show, setShow] = useState({ places: CITIES.slice(0, 5).map((c) => c.at), close: 12, key: 0 })
  const bring = (list, close = CLOSE) => setShow((s) => ({ places: list, close, key: s.key + 1 }))
  const touched = useRef(false)
  const [holy, setHoly] = useState([])
  useEffect(() => {
    let open = true
    readPlaces().then((all) => {
      if (!open) return
      setPlaces(all)
      const marked = all.filter((p) => p.at)
      if (marked.length && !touched.current) bring(marked.map((p) => p.at), 11)
    })
    loadGround().then(
      (ground) => open && setHoly(ground.holy),
      () => {},
    )
    return () => {
      open = false
    }
  }, [])

  // The phone's place, asked for only by the button. It stays on the phone
  const phone = useRef(null)
  const [here, setHere] = useState(null)
  const [state, setState] = useState('') // '', seeking, found, refused, closed
  const [asked, setAsked] = useState(false)
  useEffect(() => () => phone.current?.stop(), [])
  // The town searched for, until the phone's own place is asked for again
  const [found, setFound] = useState(null)
  const [fresh, setFresh] = useState(0) // empties the search field
  const seek = () => {
    touched.current = true
    setFound(null)
    setChosen(null)
    setFresh((n) => n + 1)
    // Browsers tell the place only to a safe address
    if (!window.isSecureContext) return setState('closed')
    setAsked(true)
    if (here) return
    phone.current?.stop()
    setState('seeking')
    const mine = follow(() => {
      const now = mine.here()
      if (now) setHere(now)
      setState(now ? 'found' : mine.refused() ? 'refused' : 'seeking')
    })
    phone.current = mine
  }
  const from = found ?? here
  const [tab, setTab] = useState('stone')
  const rows = useMemo(() => {
    if (tab === 'city') {
      return CITIES.map((city) => ({ ...city, icon: 'city', close: 12, sub: city.about }))
    }
    if (tab === 'temple') {
      return distances(holy, from ?? { at: TEMPLE })
        .slice(0, 20)
        .map(({ place, far }) => ({ ...place, icon: 'temple', close: 16.5, sub: from ? metres(far) : SEE }))
    }
    const near = from ? distances(places, from) : places.filter((p) => p.at).map((place) => ({ place }))
    return [...near, ...places.filter((p) => !p.at).map((place) => ({ place }))].map(({ place, far }) => ({
      ...place,
      icon: 'stone',
      close: CLOSE,
      sub: !place.at ? 'இடம் இன்னும் குறிக்கவில்லை' : far === undefined ? SEE : metres(far),
    }))
  }, [tab, holy, places, from])

  // Once per press: the phone with the nearest inscriptions; one far away would show the whole country
  useEffect(() => {
    if (!asked || !here || found) return
    setAsked(false)
    const by = distances(places, here)
      .slice(0, 3)
      .filter(({ far }, i) => far < 3000 || (i === 0 && far < 100000))
    bring([here.at, ...by.map(({ place }) => place.at)])
  }, [asked, here, found])

  // { id for an inscription, name, at, sub }: it has a card on the map
  const [chosen, setChosen] = useState(null)
  const [opened, setOpened] = useState(null)
  const full = places.find((p) => p.id === opened)
  // The phone's own back button closes the inscription, not the map
  const isFull = Boolean(full)
  useLayoutEffect(() => {
    onRead(isFull)
    return () => onRead(false)
  }, [isFull, onRead])
  useEffect(() => {
    if (!isFull) return
    if (!history.state?.full) history.pushState({ full: true }, '')
    const back = () => setOpened(null)
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [isFull])
  const close = () => {
    setOpened(null)
    if (history.state?.full) history.back()
  }

  const marked = useMemo(() => places.filter((p) => p.at), [places])
  const choose = (row, near) => {
    touched.current = true
    // Nothing to see on the map: its words at once
    if (!row.at) return setOpened(row.id)
    setTall(false)
    setChosen(row)
    bring([row.at], near)
  }
  const page = useRef(null)
  const side = useRef(null)
  const panel = useRef(null)
  const [tall, setTall] = useState(false)
  useTypingFit(page)
  useEffect(() => {
    panel.current?.querySelector('.is-chosen')?.scrollIntoView({ block: 'nearest' })
  }, [chosen])

  // How much of the map the panel covers: its left side, or on upright screens its foot
  const pads = () => {
    const [all, field, foot] = [side.current.parentElement, side.current.querySelector('.map-search'), side.current.querySelector('.map-panel')].map((el) => el.getBoundingClientRect())
    if (foot.width < all.width * 0.6) return { left: foot.right - all.left, right: 60, top: all.height * 0.2, bottom: 0 }
    return { left: 0, right: 0, top: field.bottom - all.top + 60, bottom: all.bottom - foot.top }
  }

  // Dragging the handle up or down opens or folds the list
  const pulled = useRef(null)
  const pull = (event) => {
    const began = pulled.current
    pulled.current = null
    if (began === null) return
    const by = event.clientY - began
    setTall(Math.abs(by) < 8 ? !tall : by < 0)
  }

  let says = ''
  if (state === 'closed') says = 'உங்கள் இருப்பிடம் https முகவரியில் மட்டுமே தெரியும்'
  else if (state === 'refused') says = 'இருப்பிடத்துக்கு அனுமதி இல்லை. உலாவியின் அமைப்பில் அனுமதி தந்து மீண்டும் முயலுக'
  else if (state === 'seeking') says = 'இருப்பிடம் தேடுகிறது…'
  else if (here?.off > VAGUE) says = `இருப்பிடம் தெளிவாக இல்லை (±${metres(here.off)}). திறந்த வெளியில் சற்று நிற்க`
  const near = found ? `${found.name} அருகில்` : here ? 'உங்கள் அருகில்' : ''

  const card = useMemo(
    () =>
      chosen && {
        at: chosen.at,
        high: Boolean(chosen.id),
        content: (
          <>
            <span className={`map-round of-${chosen.icon}`}>
              <Icon name={chosen.icon} />
            </span>
            <p>
              {chosen.name}
              {chosen.sub && <small>{chosen.sub}</small>}
            </p>
            {chosen.id && (
              <button type="button" className="map-read" onClick={() => setOpened(chosen.id)}>
                வாசிக்க
              </button>
            )}
            <button type="button" className="map-shut" aria-label="மூடுக" onClick={() => setChosen(null)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 7l10 10M17 7L7 17" />
              </svg>
            </button>
          </>
        ),
      },
    [chosen],
  )

  return (
    <>
      {full && (
        <section className="scan is-full">
          <Full key={full.id} place={full} again="வரைபடம்" onAgain={close} />
        </section>
      )}
      <section className="map-page" ref={page} hidden={isFull}>
        <LiveMap
          marks={marked}
          here={here}
          found={found}
          chosen={chosen?.id ?? chosen?.name}
          show={show}
          card={card}
          holy={tab === 'temple'}
          pads={pads}
          onChoose={(id) => choose({ ...marked.find((p) => p.id === id), icon: 'stone', sub: 'கல்வெட்டு' }, 'same')}
          onTemple={(temple) => (temple ? choose({ ...temple, icon: 'temple', sub: 'கோவில்' }, 'same') : setChosen(null))}
        >
          {(zoom) => (
            <div className={`map-side${tall ? ' is-tall' : ''}`} ref={side}>
              <h1>
                <Icon name="stone" />
                கல்வெட்டு வரைபடம்
              </h1>
              <SearchPlace
                key={fresh}
                places={marked}
                onFind={(town) => {
                  touched.current = true
                  setTall(false)
                  if (town.id) return choose({ ...town, icon: 'stone', sub: 'கல்வெட்டு' }, CLOSE)
                  setChosen(null)
                  setFound(town)
                  bring([town.at], town.close)
                }}
                onClear={() => setFound(null)}
              />
              <div className="map-tools">
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
                  © OpenStreetMap
                </a>
                <button type="button" className="map-locate" aria-label="என் இருப்பிடம்" onClick={seek}>
                  <Icon name="here" />
                </button>
                <div className="map-zoom">
                  <button type="button" aria-label="பெரிதாக்க" onClick={() => zoom(1)}>
                    +
                  </button>
                  <button type="button" aria-label="சிறிதாக்க" onClick={() => zoom(-1)}>
                    −
                  </button>
                </div>
              </div>
              <div className="map-panel" ref={panel}>
                <button
                  type="button"
                  className="map-handle"
                  aria-label={tall ? 'பட்டியலைச் சுருக்குக' : 'பட்டியலை விரிக்க'}
                  aria-expanded={tall}
                  onPointerDown={(event) => {
                    pulled.current = event.clientY
                    event.currentTarget.setPointerCapture(event.pointerId)
                  }}
                  onPointerUp={pull}
                  onPointerCancel={() => (pulled.current = null)}
                  onKeyDown={(event) => ['Enter', ' '].includes(event.key) && setTall(!tall)}
                />
                <div className="map-tabs">
                  <button type="button" className="map-near" onClick={seek}>
                    <span className="map-round">
                      <Icon name="here" />
                    </span>
                    என் அருகில்
                  </button>
                  {TABS.map(([name, label]) => (
                    <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>
                      <span className={`map-round of-${name}`}>
                        <Icon name={name} />
                      </span>
                      {label}
                    </button>
                  ))}
                </div>
                {says && (
                  <p className="map-says" role="status">
                    {says}
                  </p>
                )}
                {!says && <h2>{(tab !== 'city' && near) || TABS.find(([name]) => name === tab)[1]}</h2>}
                <ul className="map-list" tabIndex={0} aria-label={TABS.find(([name]) => name === tab)[1]}>
                  {rows.map((row) => (
                    <li key={row.id ?? `${row.name}${row.at}`} className={chosen && chosen.name === row.name ? 'is-chosen' : undefined}>
                      <button type="button" onClick={() => choose(row.sub === SEE ? { ...row, sub: KINDS[row.icon] } : row, row.close)}>
                        <span className={`map-round of-${row.icon}`}>
                          <Icon name={row.icon} />
                        </span>
                        <span>
                          {row.name}
                          <small>{row.sub}</small>
                        </span>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </LiveMap>
      </section>
    </>
  )
}
