import { useEffect, useRef, useState } from 'react'
import { carved } from '../ReadLetters.jsx'
import Art from './Art.jsx'
import { Peek, Scene } from './Picture.jsx'

const WIDE = '(width >= 1024px) and (height > 560px) and (orientation: landscape)'
const SIZES = [1, 1.2, 1.45]

/**
 * One inscription read on the map page itself: a wide panel over the map, or on upright screens the whole page.
 * Above or beside the words stands its place on the map, which leads back there
 */
export default function Reader({ place, sub, temple, onClose }) {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  useEffect(() => {
    const query = window.matchMedia(WIDE)
    const turn = () => setWide(query.matches)
    query.addEventListener('change', turn)
    return () => query.removeEventListener('change', turn)
  }, [])
  const news = Boolean(place.about || place.by)
  // With room, both writings stand side by side and the story beside them
  const parts = [
    ...(wide ? [['both', 'இரண்டும்']] : []),
    ['carved', 'சோழர் எழுத்து'],
    ['today', 'இன்றைய தமிழ்'],
    ...(news && !wide ? [['about', 'செய்தி']] : []),
  ]
  const [asked, setPart] = useState('')
  const part = parts.some(([name]) => name === asked) ? asked : parts[0][0]
  const [size, setSize] = useState(0)
  const shut = useRef(null)
  useEffect(() => shut.current.focus({ preventScroll: true }), [])

  // A finger drawn across turns to the next part
  const finger = useRef(null)
  const down = ({ touches }) => {
    const [{ clientX: x, clientY: y }] = touches
    // The phone's own swipe back begins at the edge
    finger.current = touches.length === 1 && x > 24 && x < window.innerWidth - 24 ? { x, y } : null
  }
  const up = ({ changedTouches }) => {
    const began = finger.current
    finger.current = null
    if (!began) return
    const across = changedTouches[0].clientX - began.x
    if (Math.abs(across) < 45 || Math.abs(across) < 1.5 * Math.abs(changedTouches[0].clientY - began.y)) return
    const next = parts[parts.findIndex(([name]) => name === part) + (across < 0 ? 1 : -1)]
    if (next) setPart(next[0])
  }

  const about = (
    <>
      {place.about && <p>{place.about}</p>}
      {place.by && <p className="map-by">தகவல் அளித்தவர்: {place.by}</p>}
    </>
  )
  const lines = place.text.split('\n')
  return (
    <article className="map-reader" aria-label={place.name} onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <div className="map-about">
        <div className="map-hero">
          {place.at ? (
            <button type="button" onClick={onClose}>
              <Peek at={place.at} close={17} marks={[place]} names />
              <span className="map-see">
                <Art name="here" />
                வரைபடத்தில் காண்க
              </span>
            </button>
          ) : (
            <Scene kind="temple" />
          )}
        </div>
        <header>
          <h2>
            {place.name}
            {temple && <small>{temple}</small>}
          </h2>
          <p className="map-where">{sub}</p>
        </header>
        {wide && news && (
          <div className="map-story" tabIndex={0}>
            <h3>செய்தி</h3>
            {about}
          </div>
        )}
      </div>
      <div className="map-read">
        <div className="map-bar">
          <div className="map-parts">
            {parts.map(([name, label]) => (
              <button key={name} type="button" aria-pressed={part === name} onClick={() => setPart(name)}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="map-size" aria-label="எழுத்தின் அளவை மாற்றுக" onClick={() => setSize((size + 1) % SIZES.length)}>
            <span aria-hidden="true">
              அ<b>அ</b>
            </span>
          </button>
          <button type="button" className="map-close" ref={shut} aria-label="மூடுக" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 7l10 10M17 7L7 17" />
            </svg>
          </button>
        </div>
        <div
          className={`map-words is-${part}`}
          key={part}
          style={{ '--size': SIZES[size] }}
          tabIndex={0}
          onTouchStart={down}
          onTouchEnd={up}
          onTouchCancel={() => (finger.current = null)}
        >
          {part === 'about' && about}
          {part === 'both' && (
            <>
              <h3>சோழர் எழுத்து</h3>
              <h3>இன்றைய தமிழ்</h3>
            </>
          )}
          {part !== 'about' &&
            lines.map((line, i) => [
              part !== 'today' && (
                <p key={`${i}c`} className="is-chola">
                  {carved(line)}
                </p>
              ),
              part !== 'carved' && <p key={`${i}t`}>{line}</p>,
            ])}
        </div>
      </div>
    </article>
  )
}
