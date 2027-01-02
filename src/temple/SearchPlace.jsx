import { useEffect, useRef, useState } from 'react'
import { bigYear } from '../details.js'
import { readCode } from './number.js'
import { findPast, whenOf } from './past.js'
import { Badge } from './Picture.jsx'
import { findTowns, sound } from './towns.js'

const MOST = 9

/** All that is found: kings and inscriptions by name or time, then towns and temples; but a town of just this name comes first */
async function findAll(text, places, kings, reigns) {
  const past = findPast(text, places, kings, reigns)
  const towns = whenOf(text) ? [] : await findTowns(text, places.filter((p) => p.at))
  const byName = new Set(towns.map(({ id }) => id).filter(Boolean))
  const full = (id) => places.find((p) => p.id === id)
  // Each kind leaves room for the others
  const kinged = past.kings.slice(0, towns.length || past.stones.length ? 4 : MOST)
  const stones = [...towns.filter(({ id }) => id).map(({ id }) => full(id)), ...past.stones.filter(({ id }) => !byName.has(id))].slice(0, 5)
  // Beside a king only what begins as he does, not all that sounds a little like him
  const typed = sound(text)
  const rest = towns.filter(({ id, keys }) => !id && (!kinged.length || keys.some((key) => key.startsWith(typed))))
  const first = rest.filter((t) => t.keys.includes(typed))
  return [
    ...first,
    ...kinged,
    ...stones.map((p) => ({ id: p.id, name: p.name, at: p.at, close: 19, told: ['கல்வெட்டு', p.more?.king, bigYear(p.more)].filter(Boolean).join(' · ') })),
    ...rest.filter((t) => !first.includes(t)),
  ].slice(0, MOST)
}

/** The field on the map: towns, temples, the inscriptions, and kings and years. kings and reigns: as findPast() has them */
export default function SearchPlace({ places, kings, reigns, pictures, onFind, onClear }) {
  const [text, setText] = useState('')
  const [got, setGot] = useState(null) // null while there is nothing to say
  const [failed, setFailed] = useState(false)
  const field = useRef(null)
  const picked = useRef('')

  useEffect(() => {
    if (!text.trim() || text === picked.current) return setGot(null)
    let latest = true
    findAll(text, places, kings, reigns).then(
      (found) => {
        if (!latest) return
        setFailed(false)
        setGot(found)
      },
      () => latest && setFailed(true),
    )
    return () => {
      latest = false
    }
  }, [text, places, kings, reigns])

  const pick = (town) => {
    picked.current = town.name
    setText(town.name)
    setGot(null)
    field.current?.blur()
    onFind(town)
  }
  const clear = () => {
    setText('')
    setFailed(false)
    picked.current = ''
    onClear()
    field.current?.focus()
  }

  return (
    <form
      className="map-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        if (got?.length) pick(got[0])
      }}
      onKeyDown={(event) => event.key === 'Escape' && clear()}
    >
      <div className="map-search-row">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5L21 21" />
        </svg>
        <input
          ref={field}
          value={text}
          maxLength={60}
          onChange={(event) => setText(event.target.value)}
          placeholder="ஊர், கோவில், மன்னர், ஆண்டு"
          aria-label="ஊர், கோவில், மன்னர் அல்லது ஆண்டு தேடுக"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        {text && (
          <button type="button" aria-label="தேடலை நீக்குக" onClick={clear}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>
      {(got || failed) && (
        <ul aria-live="polite">
          {failed && <li className="map-search-none">தேட முடியவில்லை. இணைப்பைப் பார்க்க</li>}
          {!failed && !got.length && <li className="map-search-none">{readCode(text) ? 'இந்த எண்ணில் கல்வெட்டு இல்லை' : whenOf(text) ? 'இந்தக் காலத்தில் கல்வெட்டு இல்லை' : 'இந்தப் பெயர் கிடைக்கவில்லை'}</li>}
          {!failed &&
            got.map((town) => (
              <li key={town.id ?? `${town.name}${town.at}`}>
                <button type="button" className={town.id || town.coin ? 'has-sign' : undefined} onClick={() => pick(town)}>
                  {town.coin ? <img src={town.coin} alt="" /> : town.id && <Badge {...pictures(town)} />}
                  <span>
                    {town.name}
                    {town.coin && <small>{town.sub}</small>}
                    {town.id && <small>{town.told}</small>}
                    {town.beside && <small>{town.beside} அருகில்</small>}
                  </span>
                </button>
              </li>
            ))}
        </ul>
      )}
    </form>
  )
}
