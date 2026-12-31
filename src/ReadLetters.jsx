import { useEffect, useRef, useState } from 'react'
import { shapes } from './scan/tamil.js'

// The dots are left out, as on the stones; only ஸ்ரீ needs its own to be drawn as one letter
export const carved = (text) =>
  text
    .split('ஸ்ரீ')
    .map((part) => part.replaceAll('\u0bcd', ''))
    .join('ஸ்ரீ')

// ெ and ை stand alone on the stone; after an empty letter they are drawn without a ring
const alone = (name) => (name === 'ெ' || name === 'ை' ? `\u00a0${name}` : name)

/** The letters as they were read. A tap chooses the nearest one, as ர is thinner than a finger */
export function ReadLetters({ rows, chosen, onChoose }) {
  const all = useRef(null)
  useEffect(() => {
    if (chosen !== null) all.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [chosen])
  const tap = (event) => {
    const row = event.target.closest('p')
    if (!row) return
    const own = event.target.closest('button')
    // A key press has no place of its own
    if (own && event.detail === 0) return onChoose(own.value)
    const far = (button) =>
      Math.min(
        ...[...button.getClientRects()].map((r) =>
          Math.hypot(Math.max(r.left - event.clientX, 0, event.clientX - r.right), Math.max(r.top - event.clientY, 0, event.clientY - r.bottom)),
        ),
      )
    const [near] = [...row.querySelectorAll('button')].map((button) => ({ button, by: far(button) })).sort((a, b) => a.by - b.by)
    if (near?.by < 24) onChoose(near.button.value)
  }
  return (
    <div className="scan-carved scan-letters" ref={all} onClick={tap}>
      {rows.map((row, r) => (
        <p key={r}>
          {row.map(({ id, options: [{ name }], gap }) => (
            <span key={id}>
              {gap && ' '}
              <button type="button" value={id} aria-pressed={id === chosen}>
                {alone(carved(name))}
              </button>
            </span>
          ))}
        </p>
      ))}
    </div>
  )
}

/** One letter close up, with what else it may be. onWrite: the shapes to stand in its place, none to take it out */
export function FixLetter({ letter, picture, onWrite, onClose }) {
  const close = useRef(null)
  const [text, setText] = useState('')
  useEffect(() => {
    const [x0, y0, x1, y1] = letter.box
    const side = Math.max(x1 - x0, y1 - y0) * 1.5
    const canvas = close.current
    canvas.width = canvas.height = 144
    canvas
      .getContext('2d')
      .drawImage(picture, (x0 + x1 - side) / 2, (y0 + y1 - side) / 2, side, side, 0, 0, canvas.width, canvas.height)
  }, [letter, picture])
  const typed = shapes(text.normalize('NFC').replace(/[^\u0b80-\u0bff]/g, ''))
  return (
    <form
      className="scan-fix"
      aria-label="எழுத்தைத் திருத்த"
      onSubmit={(event) => {
        event.preventDefault()
        if (typed.length) onWrite(typed)
        else onClose()
      }}
    >
      <canvas ref={close} role="img" aria-label="படத்தில் இந்த எழுத்து" />
      <div className="scan-guesses">
        {letter.guesses.map((name, i) => (
          <button key={name} type="button" aria-pressed={i === 0 || undefined} onClick={() => (i ? onWrite([name]) : onClose())}>
            <span>{alone(carved(name))}</span>
            <small>{alone(name)}</small>
          </button>
        ))}
      </div>
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-label="சரியான எழுத்து"
        placeholder="வேறு எழுத்து"
        maxLength={12}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      <button type="button" onClick={() => onWrite([])}>
        நீக்கு
      </button>
      <button type="submit" className="scan-main">
        சரி
      </button>
    </form>
  )
}
