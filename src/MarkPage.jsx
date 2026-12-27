import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { allMarks, dropMark, keepMark, marksFile } from './scan/marks.js'
import { toToday } from './scan/tamil.js'
import { points, useReader } from './scan/useReader.js'

const SIDE = 1600
const UNCLEAR = '?'

const middle = ({ box }) => (box[1] + box[3]) / 2

// Letters in their rows, top to bottom and left to right
function inRows(letters) {
  const rows = new Map()
  for (const l of letters) rows.set(l.row, [...(rows.get(l.row) ?? []), l])
  const mean = (row) => row.reduce((s, l) => s + middle(l), 0) / row.length
  return [...rows.values()].sort((a, b) => mean(a) - mean(b)).map((row) => row.sort((a, b) => a.box[0] - b.box[0]))
}

// Today's text as the marked letters stand
const compose = (letters) =>
  inRows(letters.filter((l) => l.text))
    .map((row) =>
      toToday(row.map((l) => ({ options: l.sure || !l.options ? [{ name: l.text, share: 1 }] : l.options, dot: l.dot, gap: l.gap })))
        .map(({ text, gap }) => (gap ? ' ' : '') + text)
        .join('')
        .trim(),
    )
    .join('\n')

// The row a new box belongs to, or a new row of its own
function rowFor(box, letters) {
  const at = (box[1] + box[3]) / 2
  const near = [...letters].sort((a, b) => Math.abs(middle(a) - at) - Math.abs(middle(b) - at))[0]
  if (near && Math.abs(middle(near) - at) < (near.box[3] - near.box[1]) * 0.7) return near.row
  return letters.reduce((m, l) => Math.max(m, l.row), -1) + 1
}

/** One picture: its letters are corrected by tapping, missed ones are drawn */
function Editor({ first, busy, onSave, onLeave }) {
  const [letters, setLetters] = useState(first.letters)
  const [chosen, setChosen] = useState(null)
  // null: the text follows the letters; once typed in by hand it stays as typed
  const [typed, setTyped] = useState(first.typed ? first.text : null)
  const [drawn, setDrawn] = useState(null)
  const [changed, setChanged] = useState(false)
  const svg = useRef(null)
  const field = useRef(null)
  const from = useRef(null)
  const { width, height } = first
  const text = typed ?? compose(letters)
  const letter = letters.find((l) => l.key === chosen)

  const spot = (event) => {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.current.getScreenCTM().inverse())
    return [Math.min(width, Math.max(0, p.x)), Math.min(height, Math.max(0, p.y))]
  }
  const boxTo = ([x, y]) => {
    const [a, b] = from.current
    return [Math.min(a, x), Math.min(b, y), Math.max(a, x), Math.max(b, y)]
  }

  const down = (event) => {
    if (busy || !event.isPrimary || event.button) return
    from.current = spot(event)
    svg.current.setPointerCapture(event.pointerId)
  }
  const move = (event) => {
    if (from.current && event.isPrimary) setDrawn(boxTo(spot(event)))
  }
  const up = (event) => {
    if (!from.current || !event.isPrimary) return
    const box = boxTo(spot(event))
    const [x, y] = from.current
    from.current = null
    setDrawn(null)
    const scale = svg.current.getScreenCTM().a
    if ((box[2] - box[0]) * scale > 9 && (box[3] - box[1]) * scale > 9) {
      const key = letters.reduce((m, l) => Math.max(m, l.key), 0) + 1
      // Put up at once: an iPhone opens its keyboard only within the touch itself
      flushSync(() => {
        setLetters([...letters, { key, box: box.map(Math.round), text: '', guess: null, row: rowFor(box, letters), sure: true }])
        setChosen(key)
        setChanged(true)
      })
      field.current?.focus()
      return
    }
    // A tap: the smallest box around it, with room for a finger
    const near = 8 / scale
    const under = letters
      .filter(({ box: b }) => x > b[0] - near && x < b[2] + near && y > b[1] - near && y < b[3] + near)
      .sort((a, b) => (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]) - (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]))
    setChosen(under[0]?.key ?? null)
  }

  const write = (value) => {
    setLetters(letters.map((l) => (l.key === chosen ? { ...l, text: value, sure: true } : l)))
    setChanged(true)
  }
  const remove = () => {
    setLetters(letters.filter((l) => l.key !== chosen))
    setChosen(null)
    setChanged(true)
  }
  const leave = () => {
    if (!changed || window.confirm('திருத்தங்களைச் சேமிக்காமல் வெளியேறவா?')) onLeave()
  }
  const save = () =>
    onSave({
      letters: letters.map((l) => ({ ...l, text: l.text.trim() })).filter((l) => l.text),
      text: text.trim(),
      typed: typed !== null,
    })

  return (
    <>
      <div className="marking-photo">
        <svg
          ref={svg}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="கல்வெட்டுப் படம்"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            from.current = null
            setDrawn(null)
          }}
        >
          <image href={first.address} width={width} height={height} />
          {letters.map(({ key, box, text: name, sure }) => (
            <g key={key} className={`${key === chosen ? 'chosen' : ''} ${sure ? 'sure' : ''}`}>
              <rect x={box[0]} y={box[1]} width={box[2] - box[0]} height={box[3] - box[1]} />
              <text x={box[0]} y={Math.max(box[1] - width * 0.006, width * 0.035)} fontSize={width * 0.042}>
                {name}
              </text>
            </g>
          ))}
          {drawn && <rect className="drawn" x={drawn[0]} y={drawn[1]} width={drawn[2] - drawn[0]} height={drawn[3] - drawn[1]} />}
        </svg>
      </div>

      <div className="marking-panel">
        <div className="marking-letter">
          {letter ? (
            <>
              <input
                ref={field}
                value={letter.text}
                onChange={(e) => write(e.target.value)}
                aria-label="சரியான எழுத்து"
                placeholder="எழுத்து"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              {(letter.options ?? []).slice(0, 4).map(({ name }) => (
                <button key={name} type="button" aria-pressed={letter.text === name} onClick={() => write(name)}>
                  {name}
                </button>
              ))}
              <button type="button" aria-pressed={letter.text === UNCLEAR} onClick={() => write(UNCLEAR)}>
                தெளிவில்லை
              </button>
              <button type="button" onClick={remove}>
                நீக்கு
              </button>
            </>
          ) : (
            <p>{busy ? 'வாசிக்கிறது…' : 'தவறான எழுத்தைத் தட்டித் திருத்துக. விடுபட்ட எழுத்தைச் சுற்றி விரலால் கட்டம் வரைக'}</p>
          )}
        </div>
        <label>
          சரியான வரிகள், இன்றைய தமிழில்
          <textarea
            value={text}
            rows={2}
            disabled={busy}
            spellCheck={false}
            onChange={(e) => {
              setTyped(e.target.value)
              setChanged(true)
            }}
          />
        </label>
        <div className="scan-tools">
          <button type="button" className="scan-main" disabled={busy || (!text.trim() && !letters.some((l) => l.text))} onClick={save}>
            சேமிக்க
          </button>
          <button type="button" onClick={leave}>
            வெளியேறு
          </button>
        </div>
      </div>
    </>
  )
}

const day = (made) => made.slice(0, 10)

function Saved({ mark, onOpen, onDrop }) {
  const [address, setAddress] = useState(null)
  useEffect(() => {
    const url = URL.createObjectURL(mark.photo)
    setAddress(url)
    return () => URL.revokeObjectURL(url)
  }, [mark.photo])
  return (
    <li>
      <button type="button" className="marking-open" onClick={onOpen}>
        {address && <img src={address} alt="" />}
        <span>{mark.text || mark.letters.map((l) => l.text).join(' ')}</span>
      </button>
      <button type="button" className="marking-drop" aria-label="இந்தப் படத்தை நீக்கு" onClick={onDrop}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </li>
  )
}

/** For the club: correct what the reader sees, so that it can be taught from real stone */
export default function MarkPage() {
  const read = useReader()
  const page = useRef(null)
  const take = useRef(null)
  const choose = useRef(null)
  const [marks, setMarks] = useState([])
  // The picture being corrected
  const [work, setWork] = useState(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const count = useRef(0)

  const trouble = () => setNote('இந்த உலாவியில் சேமிக்க முடியவில்லை. தனிப்பட்ட (Private) சாளரம் என்றால் வழக்கமான சாளரத்தில் திறக்க')
  const refresh = () => allMarks().then(setMarks)
  useEffect(() => {
    refresh().catch(trouble)
  }, [])

  const address = work?.address
  useEffect(() => () => address && URL.revokeObjectURL(address), [address])

  // While a phone's keyboard is up, the page takes just the part still seen
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const fit = () => {
      const el = page.current
      const open = view.scale < 1.05 && view.height < window.innerHeight - 120 && el.contains(document.activeElement)
      el.classList.toggle('is-typing', open)
      el.style.setProperty('--seen-top', `${view.offsetTop}px`)
      el.style.setProperty('--seen-height', `${view.height}px`)
    }
    view.addEventListener('resize', fit)
    view.addEventListener('scroll', fit)
    return () => {
      view.removeEventListener('resize', fit)
      view.removeEventListener('scroll', fit)
    }
  }, [])

  const picked = async (event) => {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    setNote('')
    const id = ++count.current
    const source = URL.createObjectURL(file)
    try {
      const picture = new Image()
      picture.src = source
      await picture.decode()
      const { canvas, image } = points(picture, [0, 0, picture.naturalWidth, picture.naturalHeight], SIDE)
      // Drawn afresh, so the place and phone written inside a photo are left behind
      const photo = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.9))
      if (!photo) throw new Error('no picture')
      const base = { photo, width: canvas.width, height: canvas.height, address: URL.createObjectURL(photo), letters: [], text: '' }
      setWork({ ...base, id })
      setBusy(true)
      const got = await read(image, { careful: true })
      if (count.current !== id) return
      const letters = (got?.letters ?? []).map((l, i) => ({
        ...l,
        key: i + 1,
        box: l.box.map(Math.round),
        text: l.options[0].name,
        guess: l.options[0].name,
        sure: false,
      }))
      setWork({ ...base, id: `${id} read`, letters, guess: compose(letters) })
    } catch {
      setNote('இந்தப் படத்தைத் திறக்க முடியவில்லை. வேறு படம் தேர்ந்தெடுக்க')
    } finally {
      URL.revokeObjectURL(source)
      if (count.current === id) setBusy(false)
    }
  }

  const leave = () => {
    count.current++
    setBusy(false)
    setWork(null)
  }

  const save = async ({ letters, text, typed }) => {
    const mark = {
      made: work.made ?? new Date().toISOString(),
      photo: work.photo,
      width: work.width,
      height: work.height,
      letters,
      text,
      typed,
      guess: work.guess ?? '',
    }
    if (work.saved) mark.id = work.saved
    try {
      await keepMark(mark)
      await refresh()
      // Asks the browser not to clear these away by itself
      navigator.storage?.persist?.().catch(() => {})
      setNote('')
      leave()
    } catch {
      trouble()
    }
  }

  const reopen = (mark) => {
    setNote('')
    const id = ++count.current
    setWork({ ...mark, id, saved: mark.id, address: URL.createObjectURL(mark.photo) })
  }

  const drop = async (mark) => {
    if (!window.confirm('இந்தப் படத்தையும் அதன் திருத்தங்களையும் நீக்கவா?')) return
    try {
      await dropMark(mark.id)
      await refresh()
    } catch {
      trouble()
    }
  }

  const download = async () => {
    try {
      const url = URL.createObjectURL(await marksFile(marks))
      const link = document.createElement('a')
      link.href = url
      link.download = `kalvettu-${day(new Date().toISOString())}-${marks.length}.json`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
      setNote('கோப்பு பதிவிறங்கியதும் அதைக் கழகத்துக்கு அனுப்புக')
    } catch {
      setNote('கோப்பை உருவாக்க முடியவில்லை')
    }
  }

  return (
    <section className={`marking ${work ? 'is-open' : ''}`} ref={page}>
      <h1>கல்வெட்டு எழுத்துத் திருத்தம்</h1>
      {work ? (
        <Editor key={work.id} first={work} busy={busy} onSave={save} onLeave={leave} />
      ) : (
        <div className="marking-start">
          <ol>
            <li>ஒன்றிரண்டு வரிகளை அருகில், நேராகப் படம் எடுக்க</li>
            <li>தவறான எழுத்துகளைத் திருத்திச் சேமிக்க</li>
            <li>கோப்பைப் பதிவிறக்கிக் கழகத்துக்கு அனுப்புக</li>
          </ol>
          <div className="scan-tools">
            <button type="button" className="scan-main" onClick={() => take.current.click()}>
              படம் எடுக்க
            </button>
            <button type="button" onClick={() => choose.current.click()}>
              படம் தேர்ந்தெடுக்க
            </button>
          </div>
          {marks.length > 0 && (
            <>
              <div className="marking-count">
                <h2>சேமித்தவை: {marks.length}</h2>
                <button type="button" onClick={download}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3v12M7 10.5l5 5 5-5M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                  </svg>
                  கோப்பாகப் பதிவிறக்க
                </button>
              </div>
              <ul tabIndex={0} aria-label="சேமித்த படங்கள்">
                {[...marks].reverse().map((mark) => (
                  <Saved key={mark.id} mark={mark} onOpen={() => reopen(mark)} onDrop={() => drop(mark)} />
                ))}
              </ul>
            </>
          )}
          <p className="marking-note">படங்கள் இந்தக் கருவியில் மட்டுமே இருக்கும்; உலாவியின் தரவை அழித்தால் அவையும் அழியும்</p>
        </div>
      )}
      <p className="marking-note" role="status">
        {note}
      </p>
      <input ref={take} type="file" accept="image/*" capture="environment" hidden onChange={picked} />
      <input ref={choose} type="file" accept="image/*" hidden onChange={picked} />
    </section>
  )
}
