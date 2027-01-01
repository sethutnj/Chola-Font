import { useEffect, useRef, useState } from 'react'
import LiveMap from '../temple/LiveMap.jsx'
import { firstLetter } from '../temple/letters.js'
import { apart, readCoordinates } from '../temple/near.js'
import { findTowns } from '../temple/towns.js'

const NONE = []
const THANJAVUR = [10.78279, 79.13184]
const pads = () => ({ left: 0, right: 0, top: 0, bottom: 0 })

/** Where the inscription is: by the name of a temple or town, by standing there, by a tap on the map, or as numbers */
export default function PickPlace({ form, at, put }) {
  const [looking, setLooking] = useState('')
  const [found, setFound] = useState(null)
  const [says, setSays] = useState('')
  // What the map goes to. Moved or tapped by hand, it stays where it is
  const [show, setShow] = useState({ places: [at ?? THANJAVUR], close: at ? 16 : 9, key: 0 })
  const open = useRef(true)
  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])
  const look = (place, close) => setShow(({ key }) => ({ places: [place], close, key: key + 1 }))

  useEffect(() => {
    if (!looking.trim()) return setFound(null)
    let latest = true
    findTowns(looking, NONE).then(
      (got) => latest && setFound(got),
      () => latest && setSays('தேட முடியவில்லை. இணைப்பைப் பார்க்க'),
    )
    return () => {
      latest = false
    }
  }, [looking])

  // Far from the place before, its temple and town are no longer true
  const go = (place, more = at && apart(at, place) > 1000 ? { temple: '', town: '' } : {}) => {
    setSays('')
    put({ where: place.map((n) => Number(n.toFixed(6))).join(', '), ...more })
  }
  const choose = (place) => {
    setLooking('')
    look(place.at, place.town ? 13 : 17)
    go(place.at, place.town ? { town: place.name } : { temple: place.name })
  }
  const here = () => {
    if (!navigator.geolocation) return setSays('இந்த உலாவியில் இருப்பிடம் கிடைக்காது')
    setSays('இருப்பிடம் தேடப்படுகிறது…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!open.current) return
        const place = [coords.latitude, coords.longitude]
        look(place, 18)
        go(place)
        setSays(`உங்கள் இருப்பிடம் குறிக்கப்பட்டது (±${Math.round(coords.accuracy)} மீ)`)
      },
      (error) => open.current && setSays(error.code === 1 ? 'இருப்பிட அனுமதி இல்லை. உலாவி அமைப்பில் அனுமதி தருக' : 'இருப்பிடம் கிடைக்கவில்லை. மீண்டும் முயலுக'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    )
  }
  return (
    <div className="vo-place">
      <div className="vo-ways">
        <label className="ad-field">
          <span>கோயில் அல்லது ஊர் தேடுக</span>
          <input
            value={looking}
            maxLength={60}
            onChange={(event) => setLooking(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setLooking('')
              if (event.key !== 'Enter') return
              event.preventDefault()
              if (found?.length) choose(found[0])
            }}
            placeholder={form.temple || form.town || 'எ.கா. திருவையாறு'}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
        <button type="button" className="ad-gold" onClick={here}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 21.500C7 15.500 5 12.700 5 9.500a7 7 0 0 1 14 0c0 3.200-2 6-7 12zM14.400 9.500a2.400 2.400 0 1 1-4.800 0 2.400 2.400 0 0 1 4.800 0z" />
          </svg>
          நான் இப்போது அங்கே இருக்கிறேன்
        </button>
        {found && (
          <ul aria-live="polite">
            {!found.length && <li className="ad-soft">இந்தப் பெயர் கிடைக்கவில்லை. வரைபடத்தில் தொட்டுக் குறிக்கலாம்</li>}
            {found.map((place) => (
              <li key={`${place.name}${place.at}`}>
                <button type="button" onClick={() => choose(place)}>
                  {place.name}
                  {place.beside && <small>{place.beside} அருகில்</small>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="vo-map">
        <LiveMap
          marks={at ? [{ id: 'here', name: form.name.trim() || 'கல்வெட்டு', at }] : NONE}
          pictures={() => ({ tint: 0, letter: firstLetter(form.name.trim() || 'கல்வெட்டு') })}
          chosen="here"
          show={show}
          pads={pads}
          onSpot={(place) => go(place)}
        >
          {(zoom) => (
            <div className="vo-zoom">
              <button type="button" aria-label="பெரிதாக்க" onClick={() => zoom(1)}>
                +
              </button>
              <button type="button" aria-label="சிறிதாக்க" onClick={() => zoom(-1)}>
                −
              </button>
            </div>
          )}
        </LiveMap>
        <p>{says || (at ? 'சரியான இடத்தைத் தொட்டு மாற்றலாம்' : 'கல்வெட்டு உள்ள இடத்தை வரைபடத்தில் தொடுக')}</p>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          © OpenStreetMap
        </a>
      </div>
      <label className="ad-field">
        <span>ஆயத்தொலைவுகள் *</span>
        <input
          value={form.where}
          onChange={(event) => {
            put({ where: event.target.value })
            const place = readCoordinates(event.target.value)
            if (place) look(place, 16)
          }}
          placeholder="10.78322, 79.13189"
          aria-invalid={Boolean(form.where.trim() && !at) || undefined}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      {form.where.trim() && !at && (
        <p className="ad-wrong" role="alert">
          இரண்டு எண்களும் வேண்டும். எடுத்துக்காட்டு: 10.78322, 79.13189
        </p>
      )}
    </div>
  )
}
