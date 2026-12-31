import { useEffect, useRef, useState } from 'react'
import PlaceForm from './temple/PlaceForm.jsx'
import { allPlaces, dropPlace, keepPlace, placesFile } from './temple/places.js'
import { ask, failure, hasStore, readPlaces } from './temple/store.js'
import { useTypingFit } from './useTypingFit.js'

const EMPTY = { name: '', text: '', about: '', by: '', at: null }

/** Without a database: the inscriptions are kept in this browser */
function OwnPlaces() {
  const [places, setPlaces] = useState(allPlaces)
  const [work, setWork] = useState(null)
  const [note, setNote] = useState('')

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
    else return 'இந்த உலாவியில் சேமிக்க முடியவில்லை'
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

  if (work) {
    const isNew = !places.some((p) => p.id === work.id)
    return <PlaceForm key={work.id} first={work} onSave={save} onDrop={isNew ? undefined : drop} onLeave={done} />
  }
  return (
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
        <button type="button" className="scan-main" onClick={() => open({ id: `p${Date.now()}`, ...EMPTY })}>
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
  )
}

/** With the database: what is written here goes to the admin, and appears once approved */
function SendPlace() {
  const [writing, setWriting] = useState(false)
  const [sent, setSent] = useState(false)
  const [places, setPlaces] = useState([])
  useEffect(() => {
    let here = true
    readPlaces().then((got) => here && setPlaces(got))
    return () => {
      here = false
    }
  }, [])

  const send = async ({ name, text, about, by, at }) => {
    const got = await ask('places', 'POST', { name, text, about, by, at })
    if (!got.ok) return failure(got)
    setSent(true)
    setWriting(false)
  }

  if (writing) return <PlaceForm first={EMPTY} saveAs="அனுப்புக" onSave={send} onLeave={() => setWriting(false)} />
  return (
    <div className="marking-panel">
      {sent ? (
        <p className="marking-note temple-sent" role="status">
          நன்றி! உங்கள் தகவல் வந்து சேர்ந்தது. நிர்வாகி சரிபார்த்த பின் தளத்தில் தோன்றும்
        </p>
      ) : (
        <p className="marking-note">உங்களுக்குத் தெரிந்த கல்வெட்டின் இடத்தையும் விவரங்களையும் அனுப்பலாம். நிர்வாகி சரிபார்த்த பின் அது தளத்தில் தோன்றும்</p>
      )}
      <ul className="temple-list" tabIndex={0} aria-label="தளத்தில் உள்ள கல்வெட்டுகள்">
        {places.map((place, i) => (
          <li key={place.id} className="temple-row">
            <b>{i + 1}</b>
            <span>{place.name}</span>
            {place.by && <small>{place.by}</small>}
          </li>
        ))}
      </ul>
      <div className="scan-tools">
        <button
          type="button"
          className="scan-main"
          onClick={() => {
            setSent(false)
            setWriting(true)
          }}
        >
          {sent ? 'இன்னொரு கல்வெட்டு' : 'புதிய கல்வெட்டு'}
        </button>
      </div>
    </div>
  )
}

/** The inscriptions and where they are, so the scan page can know one by its place */
export default function TemplePage() {
  const page = useRef(null)
  useTypingFit(page)
  return (
    <section className="marking places" ref={page}>
      <h1>கல்வெட்டு இடங்கள்</h1>
      {hasStore() ? <SendPlace /> : <OwnPlaces />}
    </section>
  )
}
