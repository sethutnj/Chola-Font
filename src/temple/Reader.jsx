import { useEffect, useRef, useState } from 'react'
import { carved } from '../ReadLetters.jsx'
import Art from './Art.jsx'

/** One inscription read on the map page itself: a wide panel over the map, or on upright screens the whole page */
export default function Reader({ place, sub, onClose }) {
  const parts = [
    ['carved', 'சோழர் எழுத்து'],
    ['today', 'இன்றைய தமிழ்'],
    ...(place.about || place.by ? [['about', 'செய்தி']] : []),
  ]
  const [part, setPart] = useState('carved')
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

  return (
    <article className="map-reader" aria-label={place.name} onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <header>
        <span className="map-round">
          <Art name="stone" />
        </span>
        <h2>
          {place.name}
          <small>{sub}</small>
        </h2>
        <button type="button" ref={shut} aria-label="மூடுக" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 7l10 10M17 7L7 17" />
          </svg>
        </button>
      </header>
      <div className="map-parts">
        {parts.map(([name, label]) => (
          <button key={name} type="button" aria-pressed={part === name} onClick={() => setPart(name)}>
            {label}
          </button>
        ))}
      </div>
      <div
        className={`map-words is-${part}`}
        key={part}
        tabIndex={0}
        onTouchStart={down}
        onTouchEnd={up}
        onTouchCancel={() => (finger.current = null)}
      >
        {part === 'about' ? (
          <>
            {place.about && <p>{place.about}</p>}
            {place.by && <p className="map-by">தகவல் அளித்தவர்: {place.by}</p>}
          </>
        ) : (
          place.text.split('\n').map((line, i) => <p key={i}>{part === 'carved' ? carved(line) : line}</p>)
        )}
      </div>
    </article>
  )
}
