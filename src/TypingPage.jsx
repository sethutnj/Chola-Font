import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import frame from './assets/frame.png'
import ChangingTitle from './ChangingTitle.jsx'
import BasedOn from './BasedOn.jsx'
import LetterBoard from './LetterBoard.jsx'
import VoiceGuide from './VoiceGuide.jsx'
import { useKeyboard } from './useKeyboard.js'
import { canListen, needsGuide, useVoice } from './useVoice.js'
import { drawLetters } from './letterImage.js'
import { countDownload } from './temple/store.js'
import { allToTamil, toTamil } from './tamil.js'
import { allToDigits, allToNumerals } from './numbers.js'

const LATIN = /[A-Za-z]/
const DIGIT = /[0-9]/

// What the keys of one word or one number give, and the same for a whole text
const converted = (keys) => (DIGIT.test(keys) ? allToNumerals(keys) : toTamil(keys))
const allConverted = (text) => allToNumerals(allToTamil(text))

// Without the dots, as on the stones. ஸ்ரீ and the letters carved as one stay joined;
// the font keeps the joined ones, dotless, at these places of its own.
const JOINED = { 'ஸ்ரீ': 'ஸ்ரீ', 'ட்டு': '\ue001', 'ண்டு': '\ue002', 'ன்றா': '\ue003' }
const dotless = (text) => text.replace(/ஸ்ரீ|ட்டு|ண்டு|ன்றா|\u0bcd/g, (part) => JOINED[part] ?? '')

// Words to try with one tap
const WORDS = ['வணக்கம்', 'தஞ்சாவூர்', 'பெரிய கோவில்', 'ராஜராஜ சோழன்', 'குந்தவை']

const SAMPLES = 'மாதிரிச் சொற்களை முயன்று பாருங்கள்'

// They come only for someone who does not type: this long after the page opens, and
// this long after the last touch or key once something has been typed and cleared
const WAIT = 10_000

// Letter sizes to step through; 1 is the normal size
const SIZES = [0.5, 0.65, 0.8, 1, 1.25, 1.5, 1.8, 2.2]

// More than this would make the page slow, for example when a whole book is pasted
const MOST = 2000

const pen = document.createElement('canvas').getContext('2d')

// How far to lower the field so its letters rest just above the line
function gapBelow(el, size) {
  if (!el.value.trim()) return size * 0.4
  pen.font = `${size}px 'Ravi Balur', 'Kavivanar', cursive`
  const ink = pen.measureText(el.value)
  const ascent = ink.fontBoundingBoxAscent
  const descent = ink.fontBoundingBoxDescent
  const lineHeight = size * 1.5
  const padding = size * 0.1
  const below = padding + (lineHeight - ascent - descent) / 2 + descent
  return Math.max(0, below - ink.actualBoundingBoxDescent - size * 0.14)
}

// A computer, worked with a mouse or a touchpad
const MOUSE = '(hover: hover) and (pointer: fine)'

const HINT = 'இங்கே தட்டச்சு செய்க'

// The largest size at which the hint, half as large as the letters, stays on one line
// and below the sample words
function hintSize(area) {
  const words = area.querySelector('.samples')
  pen.font = "100px 'Kavivanar', cursive"
  // The field keeps 0.2 of the size free on each side
  const oneLine = (area.clientWidth * 0.97) / (pen.measureText(HINT).width / 200 + 0.4)
  // The field is 1.7 times the size, lowered by 0.4
  return Math.min(oneLine, (area.clientHeight - (words?.offsetHeight ?? 0) - 10) / 1.7)
}

// Scrolled down to its last row, or short enough to be seen whole
const atEnd = (el) => el.scrollTop >= el.scrollHeight - el.clientHeight - 2

export default function TypingPage() {
  const note = useRef(null)
  const area = useRef(null)
  const field = useRef(null)
  const caret = useRef(null)
  useKeyboard(field)
  // Whether the field and the note were last left at their ends, to keep that on a turned phone
  const ends = useRef({ field: true, note: true })
  // The word being typed in English letters, or the number: where it starts and its raw keys
  const word = useRef(null)
  const [text, setText] = useState('')
  const [scale, setScale] = useState(1)
  // The size really shown, which is smaller than asked when the text is long
  const [shown, setShown] = useState(1)
  const [noDots, setNoDots] = useState(false)
  const [status, setStatus] = useState('idle')
  // A short message in place of the note, when a pasted text is too long
  const [notice, setNotice] = useState('')
  // Where the next letter from the board goes
  const [position, setPosition] = useState(0)
  // On phones and tablets the board opens from a button
  const [board, setBoard] = useState(false)
  const [guide, setGuide] = useState(false)
  const [samples, setSamples] = useState(false)
  const typed = useRef(false)
  const empty = text === ''

  useEffect(() => {
    if (!empty) {
      typed.current = true
      return
    }
    let timer = setTimeout(() => setSamples(true), WAIT)
    const again = () => {
      clearTimeout(timer)
      timer = setTimeout(() => setSamples(true), WAIT)
    }
    if (typed.current) {
      window.addEventListener('pointerdown', again)
      window.addEventListener('keydown', again)
    }
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', again)
      window.removeEventListener('keydown', again)
      setSamples(false)
    }
  }, [empty])

  // Spoken words go between the text before the caret and the text after it
  const around = useRef(['', ''])
  const voice = useVoice({
    onWords(words) {
      const [before, after] = around.current
      word.current = null
      const start = before + (before && !/\s$/.test(before) ? ' ' : '') + allConverted(words)
      show(start + (after && !/^\s/.test(after) ? ' ' : '') + after, start.length)
    },
    onProblem: setNotice,
  })

  function toggleVoice() {
    if (needsGuide) {
      setGuide(true)
      return
    }
    if (voice.listening) {
      voice.stop()
      return
    }
    const el = field.current
    const typing = document.activeElement === el
    around.current = [
      text.slice(0, typing ? el.selectionStart : position),
      text.slice(typing ? el.selectionEnd : position),
    ]
    setNotice('')
    voice.start()
  }

  const smaller = SIZES.findLast((s) => s < shown * 0.99)
  const larger = shown < scale * 0.99 ? undefined : SIZES.find((s) => s > scale)

  async function downloadImage() {
    setStatus('busy')
    try {
      await document.fonts.load("40px 'Ravi Balur'", 'அ')
      const letterSize = parseFloat(field.current.style.fontSize) / area.current.clientWidth
      const canvas = drawLetters(noDots ? dotless(text) : text, letterSize)
      const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'))
      if (!blob) throw new Error('no image')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'madhil-kalvettu.png'
      document.body.append(link)
      link.click()
      link.remove()
      countDownload('image')
      setTimeout(() => URL.revokeObjectURL(link.href), 20000)
      setStatus('idle')
    } catch {
      setStatus('failed')
    }
  }

  function show(next, position) {
    const kept = next.slice(0, MOST)
    const place = Math.min(position, kept.length)
    if (kept !== next) setNotice(`முதல் ${MOST} எழுத்துகள் மட்டும்`)
    caret.current = place
    setPosition(place)
    setText(kept)
  }

  function handleChange(event) {
    voice.cancel()
    const next = event.target.value
    const end = event.target.selectionStart

    // Phone keyboards and Tamil keyboards build a word themselves; wait for them
    if (event.nativeEvent.isComposing) {
      word.current = null
      setText(next)
      return
    }

    const active = word.current
    const shown = active ? converted(active.keys) : ''
    const wordEnd = active ? active.start + shown.length : -1
    const grown = next.length - text.length
    word.current = null

    // One more English letter or digit: redo the whole word by sound, or the whole number
    const kind = [LATIN, DIGIT].find((k) => k.test(next[end - 1]))
    if (grown === 1 && kind) {
      const joins = active && end - 1 === wordEnd && kind.test(active.keys)
      // A number met again after the caret was elsewhere goes on from its digits
      const before = joins || kind === LATIN ? '' : (next.slice(0, end - 1).match(/[௦-௲]+$/)?.[0] ?? '')
      const start = joins ? active.start : end - 1 - before.length
      const keys = (joins ? active.keys : allToDigits(before)) + next[end - 1]
      const tamil = converted(keys)
      word.current = { start, keys }
      show(next.slice(0, start) + tamil + next.slice(end), start + tamil.length)
      return
    }

    // Backspace inside that word takes back one typed letter
    if (active && event.nativeEvent.inputType === 'deleteContentBackward' && grown < 0 && end === wordEnd + grown) {
      const keys = active.keys.slice(0, -1)
      const tamil = converted(keys)
      if (keys) word.current = { start: active.start, keys }
      show(text.slice(0, active.start) + tamil + text.slice(wordEnd), active.start + tamil.length)
      return
    }

    // Everything else, such as pasted text
    show(allConverted(next), allConverted(next.slice(0, end)).length)
  }

  function typeFromBoard(letters, remove) {
    voice.cancel()
    word.current = null
    // Selected letters are replaced, as with a real keyboard
    const el = field.current
    const typing = document.activeElement === el
    const from = typing ? el.selectionStart : position
    const to = typing ? el.selectionEnd : position
    const start = to > from ? from : Math.max(0, from - remove)
    show(text.slice(0, start) + letters + text.slice(to), start + letters.length)
  }

  function clearAll() {
    voice.cancel()
    word.current = null
    show('', 0)
  }

  function openBoard() {
    field.current.blur()
    setBoard(true)
  }

  function finishWord(event) {
    const { value, selectionStart } = event.target
    word.current = null
    if (LATIN.test(value) || DIGIT.test(value)) show(allConverted(value), allConverted(value.slice(0, selectionStart)).length)
  }

  useLayoutEffect(() => {
    if (caret.current === null) return
    if (document.activeElement === field.current) {
      field.current.setSelectionRange(caret.current, caret.current)
    }
    caret.current = null
  }, [text])

  useEffect(() => {
    if (!notice) return
    // Longer messages stay longer
    const timer = setTimeout(() => setNotice(''), notice.length > 35 ? 9000 : 3000)
    return () => clearTimeout(timer)
  }, [notice])

  // The styles make room for the open board
  useLayoutEffect(() => {
    const root = document.documentElement
    if (board) root.dataset.board = ''
    window.dispatchEvent(new Event('madhil:room'))
    return () => {
      delete root.dataset.board
    }
  }, [board])

  // Shrink the letters so the whole text always fits without page scroll
  useLayoutEffect(() => {
    const fit = (changed) => {
      const el = field.current
      const seen = el.scrollTop
      const whole = el.style.overflowY !== 'auto'
      const room = area.current.clientHeight
      const largest = Math.min(area.current.clientWidth * 0.118, room * 0.36)
      const normal = Math.max(largest, 30)
      let size = Math.max(16, normal * scale)
      if (!text) size = Math.min(size, Math.max(normal, hintSize(area.current)))
      const least = Math.min(size, 20)
      for (;;) {
        el.style.fontSize = `${size}px`
        el.style.height = '0px'
        if (el.scrollHeight <= room || size <= least) break
        size = Math.max(least, size * 0.94)
      }
      el.style.height = `${Math.min(el.scrollHeight, room)}px`
      el.style.overflowY = el.scrollHeight > room + 1 ? 'auto' : 'hidden'
      // Letters added at the end are always seen; otherwise it stays where it was scrolled to
      const place = document.activeElement === el ? el.selectionStart : position
      if (place >= text.length && (changed || ends.current.field)) el.scrollTop = el.scrollHeight
      // No longer seen whole, as when the keyboard opens: about where the next letter goes
      else if (whole) el.scrollTop = (place / text.length) * el.scrollHeight - room / 2
      else el.scrollTop = seen
      ends.current.field = atEnd(el)
      el.style.transform = `translateY(${gapBelow(el, size)}px)`
      area.current.style.setProperty('--size', `${size}px`)
      // End the blinking caret just above the line; the letters stop higher still
      area.current.style.clipPath = `inset(-100vh -100vw ${size * 0.07}px)`
      // With nothing typed yet, the size asked for is kept for the letters to come
      setShown(text ? size / normal : scale)
    }
    const refit = () => fit(false)
    fit(true)
    let live = true
    document.fonts.ready.then(() => live && refit())
    window.addEventListener('resize', refit)
    window.addEventListener('madhil:room', refit)
    return () => {
      live = false
      window.removeEventListener('resize', refit)
      window.removeEventListener('madhil:room', refit)
    }
  }, [text, scale, board])

  // Today's letters between the figures: the whole text, smaller when it is long.
  // Beyond that it scrolls, and goes to the end when something is typed.
  useLayoutEffect(() => {
    const fit = (changed) => {
      const el = note.current
      const seen = el.scrollTop
      el.style.fontSize = ''
      el.style.maxHeight = ''
      let size = parseFloat(getComputedStyle(el).fontSize)
      while (el.scrollHeight > el.clientHeight + 1 && size > 14) {
        size = Math.max(14, size * 0.94)
        el.style.fontSize = `${size}px`
      }
      // Only whole rows, never half a letter
      const long = el.scrollHeight > el.clientHeight + 1
      el.style.overflowY = long ? 'auto' : 'hidden'
      if (long) {
        const row = parseFloat(getComputedStyle(el).lineHeight)
        el.style.maxHeight = `${Math.floor((el.clientHeight + 1) / row) * row}px`
      }
      el.scrollTop = changed || ends.current.note ? el.scrollHeight : seen
      ends.current.note = atEnd(el)
    }
    const refit = () => fit(false)
    fit(true)
    window.addEventListener('resize', refit)
    window.addEventListener('madhil:room', refit)
    return () => {
      window.removeEventListener('resize', refit)
      window.removeEventListener('madhil:room', refit)
    }
  }, [text, notice, board])

  useEffect(() => {
    document.fonts.load("40px 'Ravi Balur'", 'அ').then(() => window.dispatchEvent(new Event('resize')))
  }, [])

  // Computers only: ready to type as soon as the page opens. On phones and tablets the
  // field waits for a tap, so their keyboard does not come up by itself.
  useLayoutEffect(() => {
    if (window.matchMedia(MOUSE).matches) field.current.focus({ preventScroll: true })
  }, [])

  // With a mouse the caret comes back after a click anywhere else. Not on phones, where
  // a tap outside is how the keyboard is closed, nor for buttons pressed from a keyboard.
  useEffect(() => {
    if (!window.matchMedia(MOUSE).matches) return
    const back = (event) => {
      if (!event.detail || !window.getSelection().isCollapsed) return
      requestAnimationFrame(() => field.current?.focus({ preventScroll: true }))
    }
    document.addEventListener('click', back)
    return () => document.removeEventListener('click', back)
  }, [])

  return (
    <section className="typing">
      <header className="typing-head">
        <div className="typing-title">
          <ChangingTitle text="சோழர் கல்வெட்டு எழுத்து" still={text !== ''} />
        </div>
        <BasedOn />
      </header>
      <div className="typing-area" ref={area} onClick={() => field.current.focus()}>
        {!text && (
          // Their place is kept while they are away, so nothing moves when they come
          <div
            className="samples"
            data-away={samples ? undefined : ''}
            role="group"
            aria-labelledby="samples-title"
            onMouseDown={(e) => e.preventDefault()}
          >
            <p id="samples-title">{SAMPLES}</p>
            <div className="words">
              {WORDS.map((w) => (
                <button
                  key={w}
                  type="button"
                  aria-label={w}
                  onClick={(e) => {
                    // Do not open the phone keyboard for this
                    e.stopPropagation()
                    voice.cancel()
                    show(w, w.length)
                  }}
                >
                  <b aria-hidden="true">{noDots ? dotless(w) : w}</b>
                  <small aria-hidden="true">{w}</small>
                </button>
              ))}
            </div>
          </div>
        )}
        <textarea
          ref={field}
          className={noDots ? 'typing-field no-dots' : 'typing-field'}
          value={text}
          onChange={handleChange}
          onScroll={(e) => (ends.current.field = atEnd(e.target))}
          onCompositionEnd={finishWord}
          onBlur={finishWord}
          onFocus={() => setBoard(false)}
          onSelect={(e) => {
            setPosition(e.target.selectionStart)
            const w = word.current
            if (w && e.target.selectionStart !== w.start + converted(w.keys).length) word.current = null
          }}
          // In today's letters, whose font has no joined ones of its own
          placeholder={noDots ? HINT.replaceAll('\u0bcd', '') : HINT}
          aria-label={HINT}
          lang="ta"
          rows={1}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
        />
        {/* Phones and tablets: a blinking cursor before the hint until the field is tapped */}
        <span className="waiting" aria-hidden="true">{noDots ? HINT.replaceAll('\u0bcd', '') : HINT}</span>
      </div>
      <div className="typing-frame">
        <img src={frame} alt="" />
        <p className="typing-note" data-notice={notice ? '' : undefined} ref={note} onScroll={(e) => (ends.current.note = atEnd(e.target))} role={notice || voice.listening ? 'status' : undefined}>{notice || allToDigits(text.trim()) || (voice.listening ? 'கேட்கிறது… தமிழில் பேசுங்கள்' : 'உங்கள் சொற்கள், சோழர் எழுத்தில்')}</p>
      </div>
      {/* Pressing an option must not close the phone keyboard */}
      <div
        className="typing-tools"
        data-empty={text ? undefined : ''}
        role="group"
        aria-label="எழுத்து அமைப்புகள்"
        onMouseDown={(e) => e.preventDefault()}
      >
        <div className="sizes" role="group" aria-label="எழுத்து அளவு">
          <button type="button" aria-label="எழுத்தைச் சிறிதாக்கு" disabled={!smaller} onClick={() => setScale(smaller)}>
            அ−
          </button>
          <button type="button" aria-label="எழுத்தைப் பெரிதாக்கு" disabled={!larger} onClick={() => setScale(larger)}>
            அ+
          </button>
        </div>
        {/* On: with the dots. Off: without them, as on the old stones */}
        <button type="button" className="dots" role="switch" aria-checked={!noDots} onClick={() => setNoDots(!noDots)}>
          புள்ளி
          <i aria-hidden="true" />
        </button>
        {canListen && (
          <button
            type="button"
            className="voice"
            aria-label={voice.listening ? 'கேட்பதை நிறுத்து' : 'பேசித் தட்டச்சு செய்க'}
            title={voice.listening ? 'கேட்பதை நிறுத்து' : 'பேசித் தட்டச்சு செய்க'}
            aria-pressed={voice.listening}
            onClick={toggleVoice}
          >
            <i aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
              </svg>
            </i>
          </button>
        )}
        <button type="button" className="board-open" aria-label="எழுத்துப் பலகை" title="எழுத்துப் பலகை" aria-expanded={board} onClick={openBoard}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM7 10h.01M10.3 10h.01M13.7 10h.01M17 10h.01M8 14.2h8" />
          </svg>
        </button>
        <button type="button" className="clear" aria-label="எல்லாம் நீக்கு" disabled={!text} onClick={clearAll}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
          <span>எல்லாம் நீக்கு</span>
        </button>
        <button type="button" className="save" disabled={!text.trim() || status === 'busy'} onClick={downloadImage}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v12M7 10.5l5 5 5-5M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
          </svg>
          <span aria-live="polite">
            {status === 'busy' ? 'உருவாகிறது…' : status === 'failed' ? 'மீண்டும் முயல்க' : 'படமாகப் பதிவிறக்க'}
          </span>
        </button>
      </div>
      <LetterBoard
        before={text.slice(0, position)}
        empty={!text}
        onType={typeFromBoard}
        onClear={clearAll}
        onClose={() => setBoard(false)}
      />
      {guide && <VoiceGuide onClose={() => setGuide(false)} onType={() => field.current.focus()} />}
    </section>
  )
}
