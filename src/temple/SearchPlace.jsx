import { useEffect, useRef, useState } from 'react'
import { findTowns } from './towns.js'

/** An icon on the map that opens into a field: towns, temples and the marked inscriptions by name */
export default function SearchPlace({ places, onFind, onClear }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [got, setGot] = useState(null) // null while there is nothing to say
  const [failed, setFailed] = useState(false)
  const field = useRef(null)
  const icon = useRef(null)
  const picked = useRef('')

  useEffect(() => {
    if (open) field.current?.focus()
  }, [open])
  useEffect(() => {
    if (!text.trim() || text === picked.current) return setGot(null)
    let latest = true
    findTowns(text, places).then(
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
  }, [text, places])

  const pick = (town) => {
    picked.current = town.name
    setText(town.name)
    setGot(null)
    field.current?.blur()
    onFind(town)
  }
  const close = () => {
    setOpen(false)
    setText('')
    picked.current = ''
    onClear()
    requestAnimationFrame(() => icon.current?.focus({ preventScroll: true }))
  }

  if (!open) {
    return (
      <button type="button" className="map-search-icon" aria-label="ஊர் தேடுக" ref={icon} onClick={() => setOpen(true)}>
        <Glass />
      </button>
    )
  }
  return (
    <form
      className="map-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        if (got?.length) pick(got[0])
      }}
      onKeyDown={(event) => event.key === 'Escape' && close()}
    >
      <div className="map-search-row">
        <Glass />
        <input
          ref={field}
          value={text}
          maxLength={60}
          onChange={(event) => setText(event.target.value)}
          placeholder="ஊர் அல்லது கோவில்"
          aria-label="ஊர் அல்லது கோவில் பெயர்"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <button type="button" aria-label="தேடலை மூடுக" onClick={close}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      {(got || failed) && (
        <ul aria-live="polite">
          {failed && <li className="map-search-none">தேட முடியவில்லை. இணைப்பைப் பார்க்க</li>}
          {!failed && !got.length && <li className="map-search-none">இந்தப் பெயர் கிடைக்கவில்லை</li>}
          {!failed &&
            got.map((town) => (
              <li key={town.id ?? `${town.name}${town.at}`}>
                <button type="button" onClick={() => pick(town)}>
                  {town.name}
                  {town.id ? <small>கல்வெட்டு</small> : town.beside && <small>{town.beside} அருகில்</small>}
                </button>
              </li>
            ))}
        </ul>
      )}
    </form>
  )
}

const Glass = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" />
  </svg>
)
