import { useEffect, useRef, useState } from 'react'
import { inCholaLetters } from '../details.js'
import { carved } from '../ReadLetters.jsx'
import Art from './Art.jsx'
import Details, { known } from './Details.jsx'
import Lead from './Lead.jsx'
import { Peek, Scene } from './Picture.jsx'
import { useSlide } from './slide.js'
import StonePhoto from './StonePhoto.jsx'

const WIDE = '(width >= 1024px) and (height > 560px) and (orientation: landscape)'
const SIZES = [1, 1.2, 1.45]
// What may be seen of each word, together or one alone
const SHOWN = [
  ['old', 'சோழர் எழுத்து'],
  ['now', 'இன்றைய தமிழ்'],
]

/**
 * One inscription read on the map page itself: a wide panel over the map, or on upright screens the whole page.
 * Above or beside the words stands its place on the map, which leads back there
 */
export default function Reader({ place, sub, temple, mates, shared, onOpen, onClose }) {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  useEffect(() => {
    const query = window.matchMedia(WIDE)
    const turn = () => setWide(query.matches)
    query.addEventListener('change', turn)
    return () => query.removeEventListener('change', turn)
  }, [])
  // With room, the king and the tags stand beside the words, and the part has only the rest
  const [card, rest] = known(place, mates)
  const parts = [
    ['text', 'வாசகம்'],
    ...(rest || (card && !wide) ? [['about', 'தகவல்']] : []),
    ...(place.picture ? [['photo', 'படம்']] : []),
  ]
  const [asked, setPart] = useState('')
  const part = parts.some(([name]) => name === asked) ? asked : parts[0][0]
  const [size, setSize] = useState(0)
  const both = inCholaLetters(place.more)
  const [wanted, setWanted] = useState(['old', 'now'])
  const shown = both ? wanted : ['now']
  const flip = (name) => {
    const left = shown.includes(name) ? shown.filter((one) => one !== name) : [...shown, name]
    // With the last one off, the other comes on: there is always something to read
    setWanted(left.length ? left : SHOWN.map(([one]) => one).filter((one) => one !== name))
  }
  const shut = useRef(null)
  useEffect(() => shut.current.focus({ preventScroll: true }), [])

  // A finger drawn across turns to the next part
  const read = useRef(null)
  useSlide(read, { what: '.map-words', at: parts.findIndex(([name]) => name === part), count: parts.length, onTurn: (i) => setPart(parts[i][0]) })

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
          <Lead place={place} shared={shared} />
        </header>
        {wide && card && (
          <div className="map-story" tabIndex={0}>
            <Details place={place} mates={mates} only="card" />
          </div>
        )}
      </div>
      <div className="map-read" ref={read}>
        <div className="map-bar">
          {parts.length > 1 && (
            <div className="map-parts">
              {parts.map(([name, label]) => (
                <button key={name} type="button" aria-pressed={part === name} onClick={() => setPart(name)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="map-size" hidden={part === 'photo'} aria-label="எழுத்தின் அளவை மாற்றுக" onClick={() => setSize((size + 1) % SIZES.length)}>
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
        >
          {part === 'about' && <Details place={place} mates={mates} onOpen={onOpen} only={wide ? 'rest' : undefined} />}
          {part === 'photo' && <StonePhoto place={place} />}
          {/* Each word as it stands on the stone, and under it as it is written today */}
          {part === 'text' && both && (
            <div className="map-shows">
              {SHOWN.map(([name, label]) => (
                <button key={name} type="button" role="switch" aria-checked={shown.includes(name)} onClick={() => flip(name)}>
                  <i aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          )}
          {part === 'text' &&
            lines.map((line, i) => (
              <p key={i} className={`map-pairs${shown.length === 1 ? ` is-${shown[0]}` : ''}`}>
                {line.split(/\s+/).filter(Boolean).map((word, at) => (
                  <span key={at}>
                    {shown.includes('old') && <b aria-hidden={shown.length > 1}>{carved(word)}</b>}
                    {shown.includes('now') && <small>{word}</small>}{' '}
                  </span>
                ))}
              </p>
            ))}
        </div>
      </div>
    </article>
  )
}
