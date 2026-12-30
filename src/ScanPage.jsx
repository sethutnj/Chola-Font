import { useEffect, useRef, useState } from 'react'
import { points, useReader } from './scan/useReader.js'
import { follow, nearby } from './temple/near.js'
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

// The inscription known to be where the phone is, and the others beside it
function Here({ near, chosen, onChoose }) {
  const place = near.find((p) => p.id === chosen)
  return (
    <>
      {place && (
        <>
          <h2>நீங்கள் நிற்கும் இடத்தில் உள்ள கல்வெட்டு</h2>
          <h3>{place.name}</h3>
          <div className="scan-carved">
            {place.text.split('\n').map((line, i) => (
              <p key={i}>{carved(line)}</p>
            ))}
          </div>
          <h2>இன்றைய தமிழில்</h2>
          <div className="scan-today">
            {place.text.split('\n').map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
          {place.about && <p className="scan-about">{place.about}</p>}
        </>
      )}
      {near.length > (place ? 1 : 0) && (
        <div className="scan-near">
          <h2>{place ? 'இது இல்லையா? அருகில் உள்ள மற்றவை' : 'இந்த இடத்தில் குறித்துள்ள கல்வெட்டு'}</h2>
          {near
            .filter((p) => p !== place)
            .map((p) => (
              <button key={p.id} type="button" onClick={() => onChoose(p.id)}>
                {p.name}
              </button>
            ))}
        </div>
      )}
    </>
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
  const [near, setNear] = useState([])
  const [chosen, setChosen] = useState(null)
  // A newer still picture takes the place of one being read
  const latest = useRef(0)

  // Asked for only once the camera is allowed, so the phone does not ask two things at once
  const whereabouts = () => {
    if (places.length) phone.current ??= follow()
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
    // Of what is no inscription, only the names near by are offered
    if (got?.kind !== 'other' && got?.which !== false) setChosen(got?.which ?? around[0]?.id ?? null)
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
    setBusy(false)
    setResult(null)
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
    <section className={`scan is-${state}`}>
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
        {!busy && near.length > 0 && <Here near={near} chosen={chosen} onChoose={setChosen} />}
        {!chosen && lines.length > 0 && (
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
        {!chosen && !lines.length && (
          <p className={result?.kind === 'other' ? 'scan-empty is-other' : 'scan-empty'}>{message}</p>
        )}
        {!chosen && lines.length > 0 && <p className="scan-note">இது தானியங்கி வாசிப்பு; பிழைகள் இருக்கலாம்</p>}
      </div>
    </section>
  )
}
