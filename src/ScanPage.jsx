import { useEffect, useRef, useState } from 'react'
import { points, useReader } from './scan/useReader.js'
import { VAGUE, distances, follow, nearby } from './temple/near.js'
import { allPlaces } from './temple/places.js'

// How large a picture is read
const STILL = 1100

const HINTS = {
  opening: 'கேமரா திறக்கிறது…',
  live: 'ஒன்றிரண்டு வரிகளைச் சட்டத்துக்குள் காட்டுக',
  denied: 'கேமராவுக்கு அனுமதி இல்லை. அனுமதி தந்து மீண்டும் முயலுக, அல்லது படம் ஒன்றைத் தேர்ந்தெடுக்க',
  none: 'நேரடிக் கேமரா இங்கே இயங்கவில்லை. கல்வெட்டைப் படம் எடுத்து வாசிக்கலாம்',
}

// Why nothing was read
const OTHER = 'இது கல்வெட்டுப் படம் போல் தெரியவில்லை.'
const UNCLEAR = 'தமிழ் எழுத்துகள் தெளிவாகத் தெரியவில்லை. தமிழ்க் கல்வெட்டின் அருகில் சென்று, ஒன்றிரண்டு வரிகளை மட்டும் நேராகக் காட்டுக'

// The dots are left out, as on the stones; only ஸ்ரீ needs its own to be drawn as one letter
const carved = (text) =>
  text
    .split('ஸ்ரீ')
    .map((part) => part.replaceAll('\u0bcd', ''))
    .join('ஸ்ரீ')

// The published words the picture shows, with a word or two around them where its edge cut the line
function Passage({ no, rows }) {
  return (
    <>
      <h2>பதிப்பித்த நூலில் உள்ள வாசகம்</h2>
      <div className="scan-published">
        {rows.map(({ line, words, from, to }) => (
          <p key={line}>
            <span>{words.slice(0, from).trim().split(' ').slice(-2).join(' ')} </span>
            {words.slice(from, to)}
            <span> {words.slice(to).trim().split(' ').slice(0, 2).join(' ')}</span>
          </p>
        ))}
      </div>
      <p className="scan-note">
        தென்னிந்தியக் கல்வெட்டுகள், தொகுதி 2, எண் {no}. இதே வாசகம் வேறு இடங்களிலும் இருக்கலாம். மூலம்:{' '}
        <a href="https://dharmalekha.info" target="_blank" rel="noopener noreferrer">
          தர்மா திட்டம்
        </a>{' '}
        (
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">
          CC BY-SA 4.0
        </a>
        ), தமிழ் எழுத்துக்கு மாற்றப்பட்டது
      </p>
    </>
  )
}

const metres = (far) => (far < 1000 ? `${Math.round(far)} மீ` : `${Math.round(far / 1000)} கி.மீ`)

// What is known of the phone's place, so nobody is left wondering why nothing shows
function whereabout(places, phone) {
  if (phone.refused()) return 'இருப்பிடத்துக்கு அனுமதி இல்லை. உலாவியின் அமைப்பில் அனுமதி தந்து மீண்டும் திறக்க'
  const here = phone.here()
  if (!here) return 'இருப்பிடம் தேடுகிறது…'
  const sure = `துல்லியம் ±${metres(here.off)}`
  if (here.off > VAGUE) return `இருப்பிடம் தெளிவாக இல்லை (${sure}). திறந்த வெளியில் சற்று நிற்க`
  const [{ place, far }] = distances(places, here)
  return nearby(places, here).length
    ? `அருகில்: ${place.name}, ${metres(far)} (${sure})`
    : `அருகில் குறித்த கல்வெட்டு இல்லை. அடுத்தது ${metres(far)} தொலைவில் (${sure})`
}

// The marked inscriptions near by, each opening as a full page
function Near({ title, places, onChoose, children }) {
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
function Full({ place, others, doubt, onChoose, onClose, onAgain }) {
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
  return (
    <div className="full">
      <h1>{place.name}</h1>
      {!about && (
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
          <p className="full-about">{place.about}</p>
        ) : (
          <>
            {doubt && (
              <p className="full-doubt">படத்தில் உள்ள எழுத்துகள் இதனுடன் பொருந்தவில்லை. இது அருகில் உள்ள வேறு கல்வெட்டாக இருக்கலாம்</p>
            )}
            <div className={`full-words${today ? ' is-today' : ''}${from}`}>
              <div>
                <h2>கல்வெட்டில் உள்ளபடி</h2>
                <div className="scan-carved">
                  {rows.map((line, i) => (
                    <p key={i}>{carved(line)}</p>
                  ))}
                </div>
              </div>
              <div>
                <h2>இன்றைய தமிழில்</h2>
                <div className="scan-today">
                  {rows.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </div>
            </div>
            <Near title="இது இல்லையா?" places={others} onChoose={onChoose}>
              <button type="button" onClick={onClose}>
                படத்தில் வாசித்ததைக் காண்க
              </button>
            </Near>
          </>
        )}
      </div>
      <div className="scan-tools">
        <button type="button" className="scan-main" onClick={onAgain}>
          மீண்டும் வாசிக்க
        </button>
        {place.about && (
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

// The part of the video inside the frame drawn over it
function framed(video, frame) {
  const all = video.getBoundingClientRect()
  const box = frame.getBoundingClientRect()
  const { videoWidth: w, videoHeight: h } = video
  // The video covers its place, so its edges may be out of sight
  const scale = Math.max(all.width / w, all.height / h)
  const left = (all.width - w * scale) / 2
  const top = (all.height - h * scale) / 2
  const x = Math.max(0, (box.left - all.left - left) / scale)
  const y = Math.max(0, (box.top - all.top - top) / scale)
  return [x, y, Math.min(w - x, box.width / scale), Math.min(h - y, box.height / scale)]
}

export default function ScanPage() {
  const video = useRef(null)
  const frame = useRef(null)
  const still = useRef(null)
  const take = useRef(null)
  const choose = useRef(null)
  const read = useReader()
  // opening, live, still, denied, none
  const [state, setState] = useState('opening')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  // The inscriptions with a marked place, and the phone's own place while there are any
  const [places] = useState(() => allPlaces().filter((p) => p.at))
  const phone = useRef(null)
  const [where, setWhere] = useState('')
  const [near, setNear] = useState([])
  const [chosen, setChosen] = useState(null)
  const full = near.find((p) => p.id === chosen)
  // The phone's own back button closes the full page, not the scan page
  const opened = Boolean(full)
  useEffect(() => {
    if (!opened) return
    if (!history.state?.full) history.pushState({ full: true }, '')
    const back = () => setChosen(null)
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [opened])
  const close = () => {
    setChosen(null)
    if (history.state?.full) history.back()
  }
  // A newer still picture takes the place of one being read
  const latest = useRef(0)

  // Asked for only once the camera is allowed, so the phone does not ask two things at once
  const whereabouts = () => {
    if (!places.length || phone.current) return
    const mine = follow(() => setWhere(whereabout(places, mine)))
    phone.current = mine
    setWhere(whereabout(places, mine))
  }
  useEffect(() => {
    if (state === 'live') whereabouts()
  }, [state])
  useEffect(
    () => () => {
      phone.current?.stop()
      phone.current = null
    },
    [],
  )

  // The camera is on only while the page shows it moving
  const wantsCamera = state === 'opening' || state === 'live'
  useEffect(() => {
    if (!wantsCamera) return
    let stream = null
    let gone = false
    const stop = () => {
      stream?.getTracks().forEach((track) => track.stop())
      stream = null
    }
    const open = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setState('none')
      try {
        const got = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        })
        if (gone || document.hidden) {
          got.getTracks().forEach((track) => track.stop())
          return
        }
        stop()
        stream = got
        video.current.srcObject = got
        await video.current.play().catch(() => {})
        if (!gone) setState('live')
      } catch (error) {
        if (!gone) setState(error.name === 'NotAllowedError' || error.name === 'SecurityError' ? 'denied' : 'none')
      }
    }
    // Out of sight the camera is let go, and opened again on return
    const look = () => (document.hidden ? stop() : open())
    open()
    document.addEventListener('visibilitychange', look)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', look)
      stop()
    }
  }, [wantsCamera, attempt])

  // `taken`: a picture taken here and now, not one kept from elsewhere
  const readStill = async (source, part, taken) => {
    const id = ++latest.current
    const { canvas, image } = points(source, part, STILL)
    const place = still.current
    place.width = canvas.width
    place.height = canvas.height
    const pen = place.getContext('2d')
    pen.drawImage(canvas, 0, 0)
    setState('still')
    setResult(null)
    setNear([])
    setChosen(null)
    setBusy(true)
    const here = taken && phone.current ? await phone.current.best(6000) : null
    if (latest.current !== id) return
    const around = nearby(places, here)
    const got = await read(image, { careful: true, only: true, near: around.map(({ id: name, text }) => ({ id: name, text })) })
    if (latest.current !== id) return
    setNear(around)
    // Of what is no inscription, or surely another one, only the names near by are offered
    if (got?.kind !== 'other' && got?.which !== false) {
      const [first, next] = here ? distances(around, here) : []
      // The nearest stands for itself only where the phone's place is sure enough to tell it from the next
      const alone = first && (!next || (got?.fits !== false && next.far - first.far > here.off * 1.5))
      setChosen(got?.which ?? (alone ? first.place.id : null))
    }
    setBusy(false)
    setResult(got ?? { lines: [], boxes: [] })
    pen.lineWidth = Math.max(2, canvas.width / 400)
    for (const { box, share } of got?.boxes ?? []) {
      pen.strokeStyle = share > 0.6 ? '#ffd479' : 'rgb(255 212 121 / 45%)'
      pen.strokeRect(box[0], box[1], box[2] - box[0], box[3] - box[1])
    }
  }

  const freeze = () => {
    if (video.current?.videoWidth) readStill(video.current, framed(video.current, frame.current), true)
  }

  const picked = async (event) => {
    const [file] = event.target.files
    const taken = event.target === take.current
    // So that the same picture can be chosen again
    event.target.value = ''
    if (!file) return
    const address = URL.createObjectURL(file)
    try {
      const picture = new Image()
      picture.src = address
      await picture.decode()
      await readStill(picture, [0, 0, picture.naturalWidth, picture.naturalHeight], taken)
    } catch {
      latest.current++
      still.current.width = 1
      setBusy(false)
      setState('still')
      setResult({ lines: [], boxes: [] })
    } finally {
      URL.revokeObjectURL(address)
    }
  }

  const again = () => {
    latest.current++
    if (full) close()
    setBusy(false)
    setResult(null)
    setNear([])
    setState('opening')
    setAttempt((n) => n + 1)
  }

  const lines = (result?.lines ?? [])
    .map((line) => line.map(({ text, gap }) => (gap ? ' ' : '') + text).join('').trim())
    .filter(Boolean)
  // Over a plain http address a phone lends no moving camera, but still takes pictures
  const canMove = Boolean(navigator.mediaDevices?.getUserMedia)
  const blocked = state === 'denied' || state === 'none'

  let message = 'படம் எடுத்ததும் வாசித்த எழுத்துகள் இங்கே தோன்றும்'
  if (busy) message = 'வாசிக்கிறது…'
  else if (result?.kind === 'other') message = `${OTHER} தமிழ்க் கல்வெட்டைப் படம் எடுக்க, அல்லது அதன் படம் ஒன்றைத் தேர்ந்தெடுக்க`
  else if (state === 'still') message = UNCLEAR
  else if (blocked) message = ''

  return (
    <section className={`scan is-${state}${full ? ' is-full' : ''}`}>
      {full && (
        <Full
          key={full.id}
          place={full}
          others={near.filter((p) => p !== full)}
          doubt={result?.fits === false && near.length === 1}
          onChoose={setChosen}
          onClose={close}
          onAgain={canMove ? again : () => {
            close()
            take.current.click()
          }}
        />
      )}
      <h1>கல்வெட்டு வாசிப்பு</h1>

      <div className="scan-view">
        <video ref={video} playsInline muted aria-hidden="true" />
        <canvas ref={still} aria-hidden="true" />
        <div className="scan-frame" ref={frame} aria-hidden="true" />
        {HINTS[state] && <p className="scan-hint">{HINTS[state]}</p>}
      </div>

      <div className="scan-tools">
        {wantsCamera && (
          <button type="button" className="scan-main scan-take" disabled={state !== 'live'} onClick={freeze}>
            படம் எடுக்க
          </button>
        )}
        {((state === 'still' && canMove) || state === 'denied') && (
          <button type="button" className="scan-main" onClick={again}>
            {state === 'denied' ? 'மீண்டும் முயலுக' : 'மீண்டும் கேமரா'}
          </button>
        )}
        {(state === 'none' || (state === 'still' && !canMove)) && (
          <button type="button" className="scan-main" onClick={() => {
            whereabouts()
            take.current.click()
          }}>
            படம் எடுக்க
          </button>
        )}
        {!wantsCamera && (
          <button type="button" onClick={() => choose.current.click()}>
            படம் தேர்ந்தெடுக்க
          </button>
        )}
        <input ref={take} type="file" accept="image/*" capture="environment" hidden onChange={picked} />
        <input ref={choose} type="file" accept="image/*" hidden onChange={picked} />
      </div>

      <div className="scan-text" aria-live="polite" tabIndex={0}>
        <p className="scan-training">இது ஒரு தொடக்க முயற்சி. இன்னும் கற்று வருகிறோம்; விரைவில் சிறப்பாகும்</p>
        {where && <p className="scan-where">{where}</p>}
        {!busy && near.length > 0 && (
          <Near
            title={near.length > 1 ? `அருகில் ${near.length} கல்வெட்டுகள் உள்ளன. நீங்கள் பார்ப்பதைத் தேர்ந்தெடுக்க` : 'இந்த இடத்தில் குறித்துள்ள கல்வெட்டு'}
            places={near}
            onChoose={setChosen}
          />
        )}
        {lines.length > 0 && (
          <>
            {result.passage && <Passage {...result.passage} />}
            <h2>கல்வெட்டில் உள்ளபடி</h2>
            <div className="scan-carved">
              {lines.map((line, i) => (
                <p key={i}>{carved(line)}</p>
              ))}
            </div>
            <h2>இன்றைய தமிழில்</h2>
            <div className="scan-today">
              {lines.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </>
        )}
        {!lines.length && (
          <p className={result?.kind === 'other' ? 'scan-empty is-other' : 'scan-empty'}>{message}</p>
        )}
        {lines.length > 0 && <p className="scan-note">இது தானியங்கி வாசிப்பு; பிழைகள் இருக்கலாம்</p>}
      </div>
    </section>
  )
}
