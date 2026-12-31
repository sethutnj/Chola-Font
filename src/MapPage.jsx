import { useEffect, useRef, useState } from 'react'
import { Full } from './temple/Full.jsx'
import LiveMap from './temple/LiveMap.jsx'
import SearchPlace from './temple/SearchPlace.jsx'
import { VAGUE, distances, follow, metres } from './temple/near.js'
import { readPlaces } from './temple/store.js'
import { useTypingFit } from './useTypingFit.js'

// Where the map opens while no inscription has a place yet: the great temple of Thanjavur
const TEMPLE = [10.7828, 79.1318]
const CLOSE = 18

/** Every kept inscription as a point on a map, and those nearest to the phone first */
export default function MapPage() {
  const [places, setPlaces] = useState([])
  const [show, setShow] = useState({ places: [TEMPLE], close: 17, key: 0 })
  const bring = (list, close = CLOSE) => setShow((s) => ({ places: list, close, key: s.key + 1 }))
  const touched = useRef(false)
  useEffect(() => {
    let open = true
    readPlaces().then((all) => {
      if (!open) return
      setPlaces(all)
      const marked = all.filter((p) => p.at)
      if (marked.length && !touched.current) bring(marked.map((p) => p.at))
    })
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
  const seek = () => {
    touched.current = true
    setFound(null)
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
  // The town searched for, until the phone's own place is asked for again
  const [found, setFound] = useState(null)
  const from = found ?? here
  const near = from ? distances(places, from) : []
  // Once per press: the phone with the nearest inscriptions; one far away would show the whole country
  useEffect(() => {
    if (!asked || !here || found) return
    setAsked(false)
    const by = near.slice(0, 3).filter(({ far }, i) => far < 3000 || (i === 0 && far < 100000))
    bring([here.at, ...by.map(({ place }) => place.at)])
  }, [asked, here, found])

  const [chosen, setChosen] = useState(null)
  const [opened, setOpened] = useState(null)
  const full = places.find((p) => p.id === opened)
  // The phone's own back button closes the inscription, not the map
  const isFull = Boolean(full)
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

  const marked = places.filter((p) => p.at)
  const rows = [
    ...(from ? near : marked.map((place) => ({ place }))),
    ...places.filter((p) => !p.at).map((place) => ({ place })),
  ]
  const page = useRef(null)
  useTypingFit(page)
  const list = useRef(null)
  useEffect(() => {
    if (chosen) list.current?.querySelector('.is-chosen')?.scrollIntoView({ block: 'nearest' })
  }, [chosen])

  let says = ''
  if (found) says = marked.length ? `${found.name}: அருகில் உள்ள கல்வெட்டுகள்` : ''
  else if (state === 'closed') says = 'உங்கள் இருப்பிடம் https முகவரியில் மட்டுமே தெரியும்'
  else if (state === 'refused') says = 'இருப்பிடத்துக்கு அனுமதி இல்லை. உலாவியின் அமைப்பில் அனுமதி தந்து மீண்டும் முயலுக'
  else if (state === 'seeking') says = 'இருப்பிடம் தேடுகிறது…'
  else if (here?.off > VAGUE) says = `இருப்பிடம் தெளிவாக இல்லை (±${metres(here.off)}). திறந்த வெளியில் சற்று நிற்க`
  if (!says && !marked.length && places.length) says = 'இடம் குறித்த கல்வெட்டுகள் விரைவில் இங்கே தோன்றும்'

  return (
    <section className={`scan is-map${full ? ' is-full' : ''}`} ref={page}>
      {full && <Full key={full.id} place={full} again="வரைபடம்" onAgain={close} />}
      <h1>கல்வெட்டு வரைபடம்</h1>
      <div className="scan-view">
        <LiveMap
          marks={marked}
          here={here}
          found={found}
          chosen={chosen}
          show={show}
          onChoose={(id) => {
            touched.current = true
            setChosen(id)
          }}
        >
          <SearchPlace
            places={marked}
            onFind={(town) => {
              touched.current = true
              setChosen(town.id ?? null)
              setFound(town.id ? null : town)
              bring([town.at], town.close)
            }}
            onClear={() => setFound(null)}
          />
        </LiveMap>
      </div>
      <div className="scan-text" ref={list} tabIndex={0}>
        {says && (
          <p className="map-says" role="status">
            {says}
          </p>
        )}
        <ul className="map-list">
          {rows.map(({ place, far }) => (
            <li key={place.id} className={place.id === chosen ? 'is-chosen' : undefined}>
              <button
                type="button"
                disabled={!place.at}
                onClick={() => {
                  touched.current = true
                  setChosen(place.id)
                  bring([place.at], CLOSE + 1)
                }}
              >
                {place.name}
                <small>{place.at ? (far === undefined ? 'வரைபடத்தில் காண்க' : metres(far)) : 'இடம் இன்னும் குறிக்கவில்லை'}</small>
              </button>
              <button type="button" className="map-open" aria-label={`${place.name}, வாசிக்க`} onClick={() => setOpened(place.id)}>
                வாசிக்க
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="scan-tools">
        <button type="button" className="scan-main" onClick={seek}>
          என் அருகில்
        </button>
      </div>
    </section>
  )
}
