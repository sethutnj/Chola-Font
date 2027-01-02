import { useRef, useState } from 'react'
import { inCholaLetters } from '../details.js'
import { carved } from '../ReadLetters.jsx'

// The marked inscriptions near by, each opening as a full page
export function Near({ title, places, onChoose, children }) {
  return (
    <div className="scan-near">
      <h2>{title}</h2>
      {places.map((p) => (
        <button key={p.id} type="button" onClick={() => onChoose(p.id)}>
          {p.name}
          {/* How it begins, to be looked for on the stone */}
          <small>{p.text.split(/\s+/).slice(0, 5).join(' ')}…</small>
        </button>
      ))}
      {children}
    </div>
  )
}

// One inscription over the whole page: its words or what it is about, and the two buttons always in sight
export function Full({ place, others = [], doubt, onChoose, onClose, onAgain }) {
  const [about, setAbout] = useState(false)
  // On an upright phone one reading is shown at a time
  const [today, setToday] = useState(false)
  // Which side the reading comes in from; none when the page has just opened
  const [from, setFrom] = useState('')
  const tabs = useRef(null)
  const finger = useRef(null)
  const turn = (next) => {
    if (next === today) return
    setFrom(next ? ' from-right' : ' from-left')
    setToday(next)
  }
  const down = ({ touches }) => {
    const [{ clientX: x, clientY: y }] = touches
    // The phone's own swipe back begins at the edge
    const edge = x < 24 || x > window.innerWidth - 24
    finger.current = touches.length === 1 && !edge && tabs.current?.offsetHeight ? { x, y } : null
  }
  const up = ({ changedTouches }) => {
    const began = finger.current
    finger.current = null
    if (!began) return
    const across = changedTouches[0].clientX - began.x
    const along = changedTouches[0].clientY - began.y
    if (Math.abs(across) > 45 && Math.abs(across) > 1.5 * Math.abs(along)) turn(across < 0)
  }
  const rows = place.text.split('\n')
  const both = inCholaLetters(place.more)
  return (
    <div className="full">
      <h1>{place.name}</h1>
      {!about && both && (
        <div className="full-tabs" ref={tabs}>
          <button type="button" aria-pressed={!today} onClick={() => turn(false)}>
            சோழர் எழுத்து
          </button>
          <button type="button" aria-pressed={today} onClick={() => turn(true)}>
            இன்றைய தமிழ்
          </button>
        </div>
      )}
      <div
        className="full-text"
        key={`${about} ${today}`}
        tabIndex={0}
        onTouchStart={down}
        onTouchEnd={up}
        onTouchCancel={() => (finger.current = null)}
      >
        {about ? (
          <>
            {place.about && <p className="full-about">{place.about}</p>}
            {place.by && <p className="full-by">தகவல் அளித்தவர்: {place.by}</p>}
          </>
        ) : (
          <>
            {doubt && (
              <p className="full-doubt">படத்தில் உள்ள எழுத்துகள் இதனுடன் பொருந்தவில்லை. இது அருகில் உள்ள வேறு கல்வெட்டாக இருக்கலாம்</p>
            )}
            <div className={`full-words${today ? ' is-today' : ''}${from}`}>
              {both && (
                <div>
                  <h2>கல்வெட்டில் உள்ளபடி</h2>
                  <div className="scan-carved">
                    {rows.map((line, i) => (
                      <p key={i}>{carved(line)}</p>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <h2>இன்றைய தமிழில்</h2>
                <div className="scan-today">
                  {rows.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>
            </div>
            {onClose && (
              <Near title="இது இல்லையா?" places={others} onChoose={onChoose}>
                <button type="button" onClick={onClose}>
                  படத்தில் வாசித்ததைக் காண்க
                </button>
              </Near>
            )}
          </>
        )}
      </div>
      <div className="scan-tools">
        <button type="button" className="scan-main" onClick={onAgain}>
          மீண்டும் வாசிக்க
        </button>
        {(place.about || place.by) && (
          <button
            type="button"
            onClick={() => {
              setFrom('')
              setAbout(!about)
            }}
          >
            {about ? 'கல்வெட்டு வாசகம்' : 'கல்வெட்டு செய்தி'}
          </button>
        )}
      </div>
    </div>
  )
}
