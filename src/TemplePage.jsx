import { useRef, useState } from 'react'
import { readCoordinates } from './temple/near.js'
import { allPlaces, dropPlace, keepPlace, placesFile } from './temple/places.js'
import { useTypingFit } from './useTypingFit.js'

/** One inscription: its place as coordinates, and its words */
function Form({ first, isNew, onSave, onDrop, onLeave }) {
  const [name, setName] = useState(first.name)
  const [where, setWhere] = useState(first.at?.join(', ') ?? '')
  const [text, setText] = useState(first.text)
  const [about, setAbout] = useState(first.about)
  const [note, setNote] = useState('')

  const at = readCoordinates(where)
  const wrong = where.trim() && !at
  const ready = at && name.trim() && text.trim()

  const save = () => {
    const kept = onSave({ ...first, name: name.trim(), text: text.trim(), about: about.trim(), at })
    if (!kept) setNote('இந்த உலாவியில் சேமிக்க முடியவில்லை')
  }

  return (
    <div className="marking-panel">
      <label>
        கல்வெட்டின் பெயர்
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </label>
      <label>
        ஆயத்தொலைவுகள் (அட்சரேகை, தீர்க்கரேகை)
        <input
          value={where}
          onChange={(e) => setWhere(e.target.value)}
          placeholder="10.78322, 79.13189"
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <label>
        கல்வெட்டு வாசகம்
        <textarea value={text} rows={4} spellCheck={false} onChange={(e) => setText(e.target.value)} />
      </label>
      <label>
        விளக்கம்
        <textarea value={about} rows={3} spellCheck={false} onChange={(e) => setAbout(e.target.value)} />
      </label>
      <p className="marking-note temple-says" role="status">
        {note || (wrong ? 'இரண்டு எண்களும் வேண்டும். எடுத்துக்காட்டு: 10.78322, 79.13189' : '')}
      </p>
      <div className="scan-tools">
        <button type="button" className="scan-main" disabled={!ready} onClick={save}>
          சேமிக்க
        </button>
        <button type="button" onClick={onLeave}>
          வெளியேறு
        </button>
        {!isNew && (
          <button type="button" onClick={onDrop}>
            நீக்கு
          </button>
        )}
      </div>
    </div>
  )
}

/** For the club: the inscriptions and where they are, so the scan page can know one by its place */
export default function TemplePage() {
  const page = useRef(null)
  const [places, setPlaces] = useState(allPlaces)
  const [work, setWork] = useState(null)
  const [note, setNote] = useState('')
  useTypingFit(page)

  const open = (place) => {
    setNote('')
    setWork(place)
  }
  const done = () => {
    setPlaces(allPlaces())
    setWork(null)
  }
  const save = (place) => {
    const kept = keepPlace(place)
    if (kept) done()
    return kept
  }
  const drop = () => {
    if (!window.confirm(work.known ? 'இதன் இடத்தையும் திருத்தங்களையும் நீக்கவா?' : 'இந்தக் கல்வெட்டை நீக்கவா?')) return
    dropPlace(work.id)
    done()
  }

  const download = () => {
    const url = URL.createObjectURL(placesFile(places.filter((p) => p.at)))
    const link = document.createElement('a')
    link.href = url
    link.download = `kalvettu-places-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
    setNote('கோப்பு பதிவிறங்கியதும் அதைக் கழகத்துக்கு அனுப்புக')
  }

  return (
    <section className="marking places" ref={page}>
      <h1>கல்வெட்டு இடங்கள்</h1>
      {work ? (
        <Form key={work.id} first={work} isNew={!places.some((p) => p.id === work.id)} onSave={save} onDrop={drop} onLeave={done} />
      ) : (
        <div className="marking-panel">
          <p className="marking-note">கல்வெட்டைத் தேர்ந்தெடுத்து, அதன் ஆயத்தொலைவுகளையும் விவரங்களையும் எழுதுக</p>
          <ul className="temple-list" tabIndex={0} aria-label="கல்வெட்டுகள்">
            {places.map((place, i) => (
              <li key={place.id}>
                <button type="button" onClick={() => open(place)}>
                  <b>{i + 1}</b>
                  <span>{place.name}</span>
                  <small>{place.at ? place.at.join(', ') : 'இடம் இல்லை'}</small>
                </button>
              </li>
            ))}
          </ul>
          <div className="scan-tools">
            <button
              type="button"
              className="scan-main"
              onClick={() => open({ id: `p${Date.now()}`, name: '', text: '', about: '', at: null })}
            >
              புதிய கல்வெட்டு
            </button>
            <button type="button" disabled={!places.some((p) => p.at)} onClick={download}>
              கோப்பு பதிவிறக்க
            </button>
          </div>
          <p className="marking-note temple-says" role="status">
            {note}
          </p>
        </div>
      )}
    </section>
  )
}
