import { useCallback, useEffect, useRef, useState } from 'react'
import logo from '../assets/logo.png'
import { keyOf } from '../key.js'
import { COUNTED, FILES } from '../pages.js'
import { ask, hasStore } from '../temple/store.js'
import { SETS, setKept, text } from '../texts.js'
import { useTypingFit } from '../useTypingFit.js'
import Alert from './Alert.jsx'
import Icon from './Icon.jsx'
import Stones, { State, day, stateOf } from './Stones.jsx'
import Texts from './Texts.jsx'
import Visits from './Visits.jsx'
import { WORDS, keepLang, readLang, wentWrong } from './words.js'
import './admin.css'

const number = (n) => n.toLocaleString('en-IN')

function Language({ w, lang, onLang }) {
  return (
    <div className="ad-lang" role="group" aria-label={w.language}>
      {[['ta', 'தமிழ்'], ['en', 'English']].map(([code, label]) => (
        <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => onLang(code)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** On Cloudflare the browser makes a key of the password; the server on the Mac checks the password itself */
async function login(name, password) {
  if (document.documentElement.dataset.store !== 'key') return ask('login', 'POST', { name, password })
  const got = await ask('salt', 'POST', { name })
  return got.ok ? ask('login', 'POST', { name, key: await keyOf(password, got.data.salt) }) : got
}

function Login({ w, note, onIn, children }) {
  const [says, setSays] = useState('')
  const [busy, setBusy] = useState(false)
  const enter = async (event) => {
    event.preventDefault()
    const fields = new FormData(event.target)
    const password = event.target.elements.password
    setBusy(true)
    setSays('')
    const got = await login(fields.get('username').trim(), fields.get('password'))
    if (got.ok) return onIn(got.data.name)
    setBusy(false)
    password.value = ''
    password.focus()
    setSays(got.status === 401 || got.status === 400 ? 'badLogin' : got.status === 429 ? 'many' : got.status === 0 ? 'offline' : 'failed')
  }
  return (
    <form className="ad-card ad-login" onSubmit={enter}>
      <a href="#/">
        <img src={logo} alt="மதில்" />
      </a>
      <h1>{w.admin}</h1>
      <label className="ad-field">
        <span>{w.user}</span>
        <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={80} required />
      </label>
      <label className="ad-field">
        <span>{w.password}</span>
        <input name="password" type="password" autoComplete="current-password" maxLength={200} required />
      </label>
      <button className="ad-main" disabled={busy}>
        {w.enter}
      </button>
      <p className="ad-wrong" role="alert">
        {w[says || note]}
      </p>
      {children}
    </form>
  )
}

function Bars({ rows }) {
  const most = Math.max(1, ...rows.map(({ times }) => times))
  return rows.map(({ name, label, times }) => (
    <div key={name} className="ad-bar">
      <span>{label}</span>
      <span>{number(times)}</span>
      <progress max={most} value={times} aria-hidden="true" />
    </div>
  ))
}

const usedMost = (names, found) => names.map((name) => ({ name, times: 0, visitors: 0, ...found(name) })).sort((a, b) => b.times - a.times)
const pagesOf = (counts, w) =>
  usedMost(COUNTED, (name) => {
    const got = counts.pages.find((p) => p.page === name)
    return got && { times: got.views, visitors: got.visitors }
  }).map((row) => ({ ...row, label: w.pages[row.name] }))
const filesOf = (counts, w) => usedMost(FILES, (name) => counts.downloads.find((d) => d.file === name)).map((row) => ({ ...row, label: w.files[row.name] }))

function Card({ to, title, children, className = '' }) {
  return (
    <a className={`ad-card ${className}`} href={`#/admin/${to}`}>
      <h2>
        {title}
        <Icon name="go" />
      </h2>
      {children}
    </a>
  )
}

function Overview({ w, lang, places, counts, search, call }) {
  const waiting = places.filter((p) => stateOf(p) === 'waiting').length
  const approved = places.filter((p) => p.approved).length
  const wanted = search.trim().toLowerCase()
  const has = (...words) => words.some((word) => word?.toLowerCase().includes(wanted))
  if (wanted) {
    const pages = SETS.filter(({ page, fields }) => has(w.pages[page], ...fields.map(({ key }) => text(key))))
    const stones = places.filter((p) => has(p.name, p.text, p.by))
    return (
      <div className="ad-found">
        {pages.map(({ page }) => (
          <a key={page} className="ad-row" href={`#/admin/texts/${page}`}>
            <Icon name="texts" />
            <b>{w.pages[page]}</b>
            <Icon name="go" />
          </a>
        ))}
        {stones.map((p) => (
          <a key={p.id} className="ad-row" href={`#/admin/stones/${p.id}`}>
            <Icon name="stones" />
            <b lang="ta">{p.name}</b>
            <Icon name="go" />
          </a>
        ))}
        {!pages.length && !stones.length && <p className="ad-soft">{w.nothing}</p>}
      </div>
    )
  }
  return (
    <div className="ad-home">
      <Alert w={w} call={call} quiet />
      <div className="ad-three">
        <Card to="stones" title={w.toApprove}>
          <strong>{waiting}</strong>
          <p className="ad-soft">{w.areWaiting}</p>
        </Card>
        <Card to="views" title={w.views}>
          <strong>{counts ? number(counts.views) : '…'}</strong>
          <p className="ad-soft">
            {counts && number(counts.visitors)} {w.visitors}
          </p>
        </Card>
        <Card to="views" title={w.downloads}>
          {counts && <Bars rows={filesOf(counts, w).slice(0, 2)} />}
        </Card>
      </div>
      <section>
        <h2>{w.newest}</h2>
        <div className="ad-row ad-head" aria-hidden="true">
          <span>{w.stone}</span>
          <span>{w.state}</span>
          <span>{w.by}</span>
          <span>{w.came}</span>
        </div>
        {places.slice(0, 4).map((p) => (
          <a key={p.id} className="ad-row ad-wide" href={`#/admin/stones/${p.id}`}>
            <b lang="ta">{p.name}</b>
            <State w={w} place={p} />
            <span>{p.by || '—'}</span>
            <span className="ad-soft">{day(p.made, lang)}</span>
            <Icon name="go" />
          </a>
        ))}
        {!places.length && <p className="ad-soft">{w.nothing}</p>}
      </section>
      <div className="ad-two">
        <Card to="views" title={w.mostSeen}>
          {counts && <Bars rows={pagesOf(counts, w).slice(0, 4)} />}
        </Card>
        <Card to="stones" title={w.approvedOf} className="ad-gauge">
          <svg viewBox="0 0 220 116" aria-hidden="true">
            <path d="M14 108a96 96 0 0 1 192 0" />
            {approved > 0 && <path d="M14 108a96 96 0 0 1 192 0" pathLength="100" strokeDasharray={`${(approved / places.length) * 100} 200`} />}
          </svg>
          <strong>
            {approved}
            <small> / {places.length}</small>
          </strong>
        </Card>
      </div>
    </div>
  )
}

const VIEWS = ['tally', 'insights', 'latest']

function Tally({ w, counts }) {
  if (!counts) return null
  const table = (title, head, rows, total) => (
    <section className="ad-card">
      <table>
        <thead>
          <tr>
            <th scope="col">{title}</th>
            <th scope="col">{head}</th>
            <th scope="col">{w.visitors}</th>
          </tr>
        </thead>
        <tbody>
          {total && (
            <tr className="ad-total">
              <th scope="row">{w.total}</th>
              <td>{number(total.views)}</td>
              <td>{number(total.visitors)}</td>
            </tr>
          )}
          {rows.map(({ name, label, times, visitors }) => (
            <tr key={name}>
              <th scope="row">{label}</th>
              <td>{number(times)}</td>
              <td>{number(visitors)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
  return (
    <div className="ad-views">
      {table(w.page, w.views, pagesOf(counts, w), counts)}
      <div>
        {table(w.file, w.times, filesOf(counts, w))}
        <p className="ad-soft">{w.countNote}</p>
      </div>
    </div>
  )
}

function Views({ w, lang, call, counts, onNote }) {
  const [shown, setShown] = useState('tally')
  const visits = useList(call, 'admin/visits', onNote)
  return (
    <>
      <div className="ad-tabs" role="group">
        {VIEWS.map((name) => (
          <button key={name} type="button" aria-pressed={shown === name} onClick={() => setShown(name)}>
            {w[name]}
          </button>
        ))}
      </div>
      {shown === 'tally' ? <Tally w={w} counts={counts} /> : <Visits key={shown} w={w} lang={lang} data={visits} latest={shown === 'latest'} />}
    </>
  )
}

/** A list the server gives, loaded each time it is opened */
function useList(call, path, onNote) {
  const [list, setList] = useState(null)
  useEffect(() => {
    call(path).then((got) => (got.ok ? setList(got.data) : onNote(got)))
  }, [path])
  return list
}

function Log({ w, lang, call, onNote }) {
  const list = useList(call, 'admin/log', onNote)
  return (
    <ul className="ad-plain">
      {list?.map(({ time, admin, action, page, name }, i) => (
        <li key={i} className="ad-row">
          <span>
            <b>
              {w.deeds[action] ?? action}
              {(page || name) && ': '}
              {page ? w.pages[page] ?? page : <span lang="ta">{name}</span>}
            </b>
            <small>{[action !== 'begun' && (admin ?? w.visitor), day(time, lang, { dateStyle: 'medium', timeStyle: 'short' })].filter(Boolean).join(' · ')}</small>
          </span>
        </li>
      ))}
    </ul>
  )
}

function Admins({ w, lang, call, me, onNote }) {
  const list = useList(call, 'admin/admins', onNote)
  return (
    <>
      <ul className="ad-plain">
        {list?.map(({ name, made }) => (
          <li key={name} className="ad-row">
            <Icon name="admins" />
            <span>
              <b>{name}</b>
              <small>
                {w.since}: {day(made, lang, { dateStyle: 'medium' })}
              </small>
            </span>
            {name === me && <span className="ad-pill">{w.you}</span>}
          </li>
        ))}
      </ul>
      <p className="ad-soft">{w.adminNote}</p>
      <h2 className="ad-over">{w.alerts}</h2>
      <Alert w={w} call={call} />
    </>
  )
}

const MAIN = ['home', 'texts', 'stones', 'views']
const REST = ['log', 'admins']
const SEARCH = { home: 'findAll', texts: 'findText', stones: 'findStone' }

// #/admin/stones/<id>: the section and what is open in it, so that the phone's back button works inside the panel
const readWhere = () => {
  const [, , section, open] = window.location.hash.split('/')
  return { section: [...MAIN, ...REST, 'more'].includes(section) ? section : 'home', open: open ?? '' }
}

function Panel({ me, w, lang, language, onOut }) {
  const [{ section, open }, setWhere] = useState(readWhere)
  const [places, setPlaces] = useState([])
  const [counts, setCounts] = useState(null)
  const [search, setSearch] = useState('')
  const [trouble, setTrouble] = useState(null)
  // What is written but not saved. It stays while one looks elsewhere in the panel
  const [texts, setTexts] = useState({})
  const [stones, setStones] = useState({})
  const unsaved = Object.entries(texts).some(([key, { value }]) => value.trim() !== text(key)) || Object.keys(stones).length > 0

  // A login that has ended leads back to the login page
  const call = useCallback(async (...what) => {
    const got = await ask(...what)
    if (got.status === 401) onOut('again')
    return got
  }, [])

  useEffect(() => {
    const go = () => setWhere(readWhere())
    window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [])
  useEffect(() => {
    setSearch('')
    setTrouble(null)
    const take = (path, use) => call(path).then((got) => (got.ok ? use(got.data) : setTrouble(got)))
    if (['home', 'stones'].includes(section)) take('admin/places', setPlaces)
    if (['home', 'views'].includes(section)) take('admin/views', setCounts)
    if (['home', 'texts'].includes(section)) {
      take('admin/texts', (now) => {
        setKept(now)
        // Shows them at once
        setTexts((all) => ({ ...all }))
      })
    }
  }, [section])
  useEffect(() => {
    if (!unsaved) return
    const ask = (event) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [unsaved])

  const leave = async () => {
    if (unsaved && !window.confirm(w.sureOut)) return
    await ask('logout', 'POST')
    onOut('')
  }
  const waiting = places.filter((p) => stateOf(p) === 'waiting').length
  const link = (name, label = w[name]) => (
    <a key={name} href={`#/admin/${name}`} title={w[name]} aria-current={section === name ? 'page' : undefined}>
      <Icon name={name} />
      <span>{label}</span>
      {name === 'stones' && waiting > 0 && <b>{waiting}</b>}
    </a>
  )
  const out = (
    <button type="button" title={w.out} onClick={leave}>
      <Icon name="out" />
      <span>{w.out}</span>
    </button>
  )
  const site = (
    <a href="#/" target="_blank" rel="noopener" title={w.site}>
      <Icon name="site" />
      <span>{w.site}</span>
    </a>
  )
  const same = { w, lang, call, search }
  return (
    <>
      <aside className="ad-side">
        <a href="#/admin/home" className="ad-logo">
          <img src={logo} alt="மதில்" />
        </a>
        <p>{w.admin}</p>
        <nav>{MAIN.map((name) => link(name))}</nav>
        <nav className="ad-low">
          {REST.map((name) => link(name))}
          {site}
          {out}
        </nav>
        {language}
      </aside>
      <main className={`ad-work in-${section}`}>
        <header className="ad-top">
          <img src={logo} alt="" />
          <h1>{w[section]}</h1>
          {SEARCH[section] && (
            <label className="ad-find">
              <Icon name="find" />
              <input type="search" value={search} placeholder={w[SEARCH[section]]} aria-label={w[SEARCH[section]]} onChange={(event) => setSearch(event.target.value)} />
            </label>
          )}
          {section === 'stones' && (
            <a className="ad-gold" href="#/admin/stones/new">
              + {w.add}
            </a>
          )}
        </header>
        {trouble && (
          <p className="ad-wrong" role="alert">
            {trouble.status === 0 ? w.offline : w.failed}
          </p>
        )}
        <div className="ad-body">
          {section === 'home' && <Overview {...same} places={places} counts={counts} />}
          {section === 'texts' && <Texts {...same} page={open} drafts={texts} setDrafts={setTexts} />}
          {section === 'stones' && <Stones {...same} places={places} onPlaces={setPlaces} open={open} drafts={stones} setDrafts={setStones} />}
          {section === 'views' && <Views {...same} counts={counts} onNote={setTrouble} />}
          {section === 'log' && <Log {...same} onNote={setTrouble} />}
          {section === 'admins' && <Admins {...same} me={me} onNote={setTrouble} />}
          {section === 'more' && (
            <nav className="ad-more">
              {REST.map((name) => link(name))}
              {site}
              {out}
              {language}
            </nav>
          )}
        </div>
      </main>
      <nav className="ad-dock" aria-label={w.admin}>
        {MAIN.map((name) => link(name, name === 'texts' ? w.textsShort : w[name]))}
        {link('more')}
      </nav>
    </>
  )
}

/** For the admins: the words of the pages, the inscriptions, and how much is looked at. The server guards it, not this page. */
export default function AdminPage() {
  const page = useRef(null)
  // undefined until known, null when nobody is logged in
  // On the Mac with the data of the site online: the admins log in there, over https
  const { online } = document.documentElement.dataset
  const [name, setName] = useState(hasStore() && !online ? undefined : null)
  const [note, setNote] = useState('')
  const [lang, setLang] = useState(readLang)
  const w = WORDS[lang]
  useTypingFit(page)
  useEffect(() => {
    if (hasStore() && !online) ask('me').then(({ data }) => setName(data?.name ?? null))
  }, [])
  const language = (
    <Language
      w={w}
      lang={lang}
      onLang={(code) => {
        keepLang(code)
        setLang(code)
      }}
    />
  )

  return (
    <section className="ad" ref={page} lang={lang}>
      {!hasStore() && (
        <div className="ad-card ad-login">
          <h1>{w.admin}</h1>
          <p>{w.noStore}</p>
          {language}
        </div>
      )}
      {online && (
        <div className="ad-card ad-login">
          <h1>{w.admin}</h1>
          <p>{w.goOnline}</p>
          <a className="ad-main" href={`${online}/#/admin`}>
            {w.toOnline}
          </a>
          {language}
        </div>
      )}
      {hasStore() && !online && name === null && (
        <Login w={w} note={note} onIn={setName}>
          {language}
        </Login>
      )}
      {name && (
        <Panel
          me={name}
          w={w}
          lang={lang}
          language={language}
          onOut={(why) => {
            setNote(why)
            setName(null)
          }}
        />
      )}
    </section>
  )
}
