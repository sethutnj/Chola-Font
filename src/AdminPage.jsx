import { useEffect, useRef, useState } from 'react'
import PlaceForm from './temple/PlaceForm.jsx'
import { COUNTED, FILES } from './pages.js'
import { ask, failure, hasStore } from './temple/store.js'
import { useTypingFit } from './useTypingFit.js'

const day = (time) => new Date(time).toLocaleString('ta-IN', { dateStyle: 'medium', timeStyle: 'short' })

function Login({ note, onIn }) {
  const [says, setSays] = useState(note)
  const [busy, setBusy] = useState(false)
  const enter = async (event) => {
    event.preventDefault()
    const fields = new FormData(event.target)
    const password = event.target.elements.password
    setBusy(true)
    setSays('')
    const got = await ask('login', 'POST', { name: fields.get('username').trim(), password: fields.get('password') })
    if (got.ok) return onIn(got.data.name)
    setBusy(false)
    password.value = ''
    password.focus()
    setSays(got.status === 401 || got.status === 400 ? 'பெயர் அல்லது கடவுச்சொல் தவறு' : failure(got))
  }
  return (
    <form className="marking-panel admin-login" onSubmit={enter}>
      <label>
        பயனர் பெயர்
        <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={80} required />
      </label>
      <label>
        கடவுச்சொல்
        <input name="password" type="password" autoComplete="current-password" maxLength={200} required />
      </label>
      <button disabled={busy}>உள்நுழைக</button>
      <p className="marking-note temple-says" role="alert">
        {says}
      </p>
    </form>
  )
}

/** One inscription in full, with what can be done to it */
function View({ place, note, onApprove, onEdit, onDrop, onLeave }) {
  const { name, at, text, about, by, made, approved } = place
  return (
    <div className="marking-panel">
      <div className="admin-view" tabIndex={0}>
        <h2>{name}</h2>
        <dl>
          <dt>தகவல் அளித்தவர்</dt>
          <dd>{by || '—'}</dd>
          <dt>ஆயத்தொலைவுகள்</dt>
          <dd>{at ? at.join(', ') : 'இடம் இல்லை'}</dd>
          <dt>கல்வெட்டு வாசகம்</dt>
          <dd>{text}</dd>
          <dt>விளக்கம்</dt>
          <dd>{about || '—'}</dd>
          <dt>வந்த நாள்</dt>
          <dd>{day(made)}</dd>
        </dl>
      </div>
      <p className="marking-note temple-says" role="status">
        {note}
      </p>
      <div className="scan-tools">
        <button type="button" className={approved ? undefined : 'scan-main'} onClick={onApprove}>
          {approved ? 'மறைக்க' : 'ஏற்க'}
        </button>
        <button type="button" className={approved ? 'scan-main' : undefined} onClick={onEdit}>
          திருத்த
        </button>
        <button type="button" onClick={onDrop}>
          நீக்கு
        </button>
        <button type="button" onClick={onLeave}>
          திரும்ப
        </button>
      </div>
    </div>
  )
}

const NAMES = {
  home: 'முகப்பு',
  enter: 'எழுத்துரு',
  learn: 'கற்க',
  practice: 'பயிற்சி',
  about: 'அறிமுகம்',
  download: 'பதிவிறக்கம்',
  contact: 'தொடர்புக்கு',
  scan: 'கல்வெட்டு வாசிப்பு',
  map: 'கல்வெட்டு வரைபடம்',
  mark: 'எழுத்துத் திருத்தம்',
  temple: 'கல்வெட்டு இடங்கள்',
}
const FILE_NAMES = {
  image: 'எழுத்துப் படம்',
  manual: 'எழுத்துரு கையேடு',
  cards: 'எழுத்து அட்டைகள்',
  asked: 'எழுத்துரு கேட்டவர்கள்',
}
const number = (n) => n.toLocaleString('en-IN')

function Row({ name, times, visitors, head }) {
  return (
    <tr className={head && 'admin-total'}>
      <th scope="row">{name}</th>
      <td>{number(times)}</td>
      <td>{number(visitors)}</td>
    </tr>
  )
}

/** How often each page was opened and each file taken, and by how many different visitors; the most used first */
function Views({ counts }) {
  const none = { times: 0, visitors: 0 }
  const sorted = (names, found) => names.map((name) => ({ ...(found(name) ?? none), name })).sort((a, b) => b.times - a.times)
  const pages = sorted(COUNTED, (name) => {
    const got = counts.pages.find((p) => p.page === name)
    return got && { times: got.views, visitors: got.visitors }
  })
  const files = sorted(FILES, (name) => {
    const got = counts.downloads.find((d) => d.file === name)
    return got && { times: got.times, visitors: got.visitors }
  })
  return (
    <div className="admin-views" tabIndex={0} role="region" aria-label="பார்வைகள்">
      <table>
        <thead>
          <tr>
            <th scope="col">பக்கம்</th>
            <th scope="col">பார்வைகள்</th>
            <th scope="col">பார்வையாளர்கள்</th>
          </tr>
        </thead>
        <tbody>
          <Row head name="மொத்தம்" times={counts.views} visitors={counts.visitors} />
          {pages.map(({ name, ...row }) => (
            <Row key={name} name={NAMES[name]} {...row} />
          ))}
        </tbody>
      </table>
      <table>
        <thead>
          <tr>
            <th scope="col">பதிவிறக்கம்</th>
            <th scope="col">முறை</th>
            <th scope="col">பார்வையாளர்கள்</th>
          </tr>
        </thead>
        <tbody>
          {files.map(({ name, ...row }) => (
            <Row key={name} name={FILE_NAMES[name]} {...row} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Work({ onOut }) {
  const [places, setPlaces] = useState(null)
  // 'waiting', 'approved' or 'views'
  const [tab, setTab] = useState('waiting')
  const [counts, setCounts] = useState(null)
  const [open, setOpen] = useState(null)
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState('')

  // A login that has ended leads back to the login page
  const call = async (...what) => {
    const got = await ask(...what)
    if (got.status === 401) onOut('மீண்டும் உள்நுழைக')
    return got
  }
  const load = async () => {
    const got = await call('admin/places')
    if (got.ok) setPlaces(got.data)
    else setNote(failure(got))
  }
  const count = async () => {
    const got = await call('admin/views')
    if (got.ok) setCounts(got.data)
    else setNote(failure(got))
  }
  useEffect(() => {
    load()
  }, [])

  const place = places?.find((p) => p.id === open)
  const back = () => {
    setOpen(null)
    setEditing(false)
    setNote('')
    load()
  }
  const change = async (what) => {
    const got = await call(`admin/places/${place.id}`, 'PUT', { seen: place.changed, ...what })
    if (!got.ok) return failure(got)
    setPlaces((all) => all.map((p) => (p.id === place.id ? got.data : p)))
  }
  const approve = async () => {
    const wrong = await change({ approved: !place.approved })
    if (wrong) setNote(wrong)
    else back()
  }
  const edit = async ({ name, text, about, by, at }) => {
    const wrong = await change({ place: { name, text, about, by, at } })
    if (wrong) return wrong
    setNote('சேமிக்கப்பட்டது')
    setEditing(false)
  }
  const drop = async () => {
    if (!window.confirm(`"${place.name}" கல்வெட்டை நீக்கவா?`)) return
    const got = await call(`admin/places/${place.id}`, 'DELETE')
    if (got.ok || got.status === 404) back()
    else setNote(failure(got))
  }
  const leave = async () => {
    await ask('logout', 'POST')
    onOut('')
  }

  if (place && editing) return <PlaceForm first={place} free onSave={edit} onLeave={() => setEditing(false)} />
  if (place) {
    const start = () => {
      setNote('')
      setEditing(true)
    }
    return <View place={place} note={note} onApprove={approve} onEdit={start} onDrop={drop} onLeave={back} />
  }

  const of = (which) => places?.filter((p) => p.approved === (which === 'approved'))
  const shown = of(tab) ?? []
  const choose = (which) => {
    setNote('')
    setTab(which)
    if (which === 'views') count()
  }
  const button = (which, label) => (
    <button type="button" aria-pressed={tab === which} onClick={() => choose(which)}>
      {label}
      {which !== 'views' && <i>{of(which)?.length ?? ''}</i>}
    </button>
  )
  return (
    <div className="marking-panel">
      <div className="admin-bar">
        {button('waiting', 'காத்திருப்பவை')}
        {button('approved', 'ஏற்றவை')}
        {button('views', 'பார்வைகள்')}
        <button type="button" className="admin-out" aria-label="வெளியேறு" onClick={leave}>
          {/* On phones the icon stands for the word */}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10 4H5v16h5M9 12h12M17 8l4 4-4 4" />
          </svg>
          <span>வெளியேறு</span>
        </button>
      </div>
      {tab === 'views' && counts && <Views counts={counts} />}
      <ul className="temple-list" hidden={tab === 'views'} tabIndex={0} aria-label="கல்வெட்டுகள்">
        {shown.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              className="admin-row"
              onClick={() => {
                setNote('')
                setOpen(p.id)
              }}
            >
              <b>{i + 1}</b>
              <span>{p.name}</span>
              {!p.at && <small>இடம் இல்லை</small>}
              <small>{[p.by, day(p.made)].filter(Boolean).join(' · ')}</small>
            </button>
          </li>
        ))}
      </ul>
      <p className="marking-note temple-says" role="status">
        {note ||
          (tab === 'views'
            ? counts && 'பல பக்கங்களைப் பார்த்தவரும் மொத்தத்தில் ஒருவராகவே எண்ணப்படுவார்'
            : places && !shown.length && 'இங்கே எதுவும் இல்லை')}
      </p>
    </div>
  )
}

/** For the admins: what was sent in, to be read, corrected and approved. The server guards it, not this page. */
export default function AdminPage() {
  const page = useRef(null)
  // undefined until known, null when nobody is logged in
  const [name, setName] = useState(hasStore() ? undefined : null)
  const [note, setNote] = useState('')
  useTypingFit(page)
  useEffect(() => {
    if (hasStore()) ask('me').then(({ data }) => setName(data?.name ?? null))
  }, [])
  const out = (why) => {
    setNote(why)
    setName(null)
  }

  return (
    <section className="marking places" ref={page}>
      <h1>நிர்வாகம்</h1>
      {!hasStore() && (
        <div className="marking-panel">
          <p className="marking-note">இந்தத் தளத்தில் தரவுத்தளம் இன்னும் இணைக்கப்படவில்லை</p>
        </div>
      )}
      {hasStore() && name === null && <Login note={note} onIn={setName} />}
      {name && <Work onOut={out} />}
    </section>
  )
}
