import { Fragment, useState } from 'react'
import { GROUPS, KEYS, LONGEST, TAGS } from '../details.js'
import Suggest, { SUGGEST } from './Suggest.jsx'
import { readCoordinates } from '../temple/near.js'
import { codeOf, readCode } from '../temple/number.js'
import { Peek } from '../temple/Picture.jsx'
import Icon from './Icon.jsx'
import Photo from './Photo.jsx'
import { wentWrong } from './words.js'

export const stateOf = (place) => (place.approved ? 'approved' : place.hidden ? 'hidden' : 'waiting')
export const day = (time, lang, how = { day: 'numeric', month: 'short' }) => new Date(time).toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', how)

export function State({ w, place }) {
  const state = stateOf(place)
  return (
    <span className="ad-pill">
      <i className={`ad-dot is-${state}`} />
      {w[state]}
    </span>
  )
}

const NEW = { name: '', at: null, text: '', about: '', by: '' }
const draftOf = (place) => ({
  name: place.name,
  where: place.at?.join(', ') ?? '',
  text: place.text,
  about: place.about,
  by: place.by ?? '',
  ...Object.fromEntries(KEYS.map((key) => [key, place.more?.[key] ?? ''])),
  seen: place.changed,
})
const SAME = ['name', 'where', 'text', 'about', 'by', ...KEYS]

function Editor({ w, lang, place, draft, setDraft, call, onPlaces }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const first = draftOf(place ?? NEW)
  const now = draft ?? first
  const dirty = Boolean(draft) && SAME.some((key) => draft[key].trim() !== first[key].trim())
  const at = readCoordinates(now.where)
  const wrong = Boolean(now.where.trim()) && !at
  const ready = !busy && !wrong && now.name.trim() && now.text.trim()

  const write = (key) => (event) => {
    setNote('')
    setDraft({ ...now, [key]: event.target.value })
  }
  const send = async (approved) => {
    setBusy(true)
    const words = { name: now.name.trim(), text: now.text.trim(), about: now.about.trim(), by: now.by.trim(), at, more: Object.fromEntries(KEYS.map((key) => [key, now[key].trim()])) }
    const got = place
      ? await call(`admin/places/${place.id}`, 'PUT', { seen: now.seen, ...(dirty && { place: words }), ...(approved !== undefined && { approved }) })
      : await call('admin/places', 'POST', { place: words, approved: Boolean(approved) })
    setBusy(false)
    if (got.ok) {
      setDraft(null)
      onPlaces((all) => (place ? all.map((p) => (p.id === place.id ? got.data : p)) : [got.data, ...all]))
      setNote(w.saved)
      if (!place) location.replace(`#/admin/stones/${got.data.id}`)
      return
    }
    setNote(wentWrong(w, got))
    if (got.status !== 409) return
    const all = await call('admin/places')
    if (!all.ok) return
    const other = all.data.find(({ id }) => id === place.id)
    onPlaces(() => all.data)
    if (other) setDraft({ ...now, seen: other.changed })
  }
  const drop = async () => {
    if (!window.confirm(`“${place.name}” ${w.sureDrop}`)) return
    const got = await call(`admin/places/${place.id}`, 'DELETE')
    if (!got.ok && got.status !== 404) return setNote(wentWrong(w, got))
    setDraft(null)
    onPlaces((all) => all.filter((p) => p.id !== place.id))
    location.replace('#/admin/stones')
  }
  const field = (key, label, more = {}) => (
    <label className="ad-field">
      <span>{label}</span>
      {more.rows ? (
        <textarea value={now[key]} onChange={write(key)} lang="ta" spellCheck={false} {...more} />
      ) : (
        <input value={now[key]} onChange={write(key)} lang="ta" autoComplete="off" spellCheck={false} {...more} />
      )}
    </label>
  )

  const tongue = lang === 'ta' ? 0 : 1
  const detail = (key, words) => <Fragment key={key}>{field(key, words[tongue], { list: SUGGEST[key] && `all-${key}`, maxLength: LONGEST, placeholder: words[2] && `${w.such} ${words[2]}` })}</Fragment>

  return (
    <form
      className="ad-card ad-form"
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
    >
      <header>
        <a className="ad-back" href="#/admin/stones" aria-label={w.back}>
          <Icon name="back" />
        </a>
        <h2>
          {place ? place.name : w.addTitle}
          {place?.no && <small lang="ta">{codeOf(place.no)}</small>}
        </h2>
        {place && <State w={w} place={place} />}
      </header>
      <Suggest />
      <div className="ad-fields">
        {field('name', w.name, { maxLength: 120 })}
        {at && (
          <div className="ad-map">
            <Peek at={at} close={14.4} marks={[{ id: 'here', at }]} names />
          </div>
        )}
        {field('where', w.where, { lang: 'en', placeholder: '10.78322, 79.13189', 'aria-invalid': wrong || undefined })}
        {wrong && (
          <p className="ad-wrong" role="alert">
            {w.badPlace}
          </p>
        )}
        {place && (
          <Photo w={w} place={place} call={call} onPhoto={(photo) => onPlaces((all) => all.map((p) => (p.id === place.id ? { ...p, photo } : p)))} />
        )}
        {field('text', w.words, { rows: 5, maxLength: 20000 })}
        {field('about', w.about, { rows: 3, maxLength: 5000 })}
        {GROUPS.map(({ name, label, fields }) => (
          <details key={name} className="ad-more">
            <summary>
              {label[tongue]} <small>{fields.filter(([key]) => now[key].trim()).length || ''}</small>
            </summary>
            <div>{fields.map(([key, ...words]) => detail(key, words))}</div>
          </details>
        ))}
        {detail(TAGS[0], TAGS.slice(1))}
        {field('by', w.by, { maxLength: 80 })}
        {place && (
          <p className="ad-soft">
            {w.came}: {day(place.made, lang, { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
        )}
      </div>
      <footer>
        {!place?.approved && (
          <button type="button" className="ad-main" disabled={!ready} onClick={() => send(true)}>
            {w.approve}
          </button>
        )}
        <button className="ad-gold" disabled={!ready || !dirty}>
          {w.save}
        </button>
        {place && stateOf(place) !== 'hidden' && (
          <button type="button" disabled={!ready} onClick={() => send(false)}>
            {w.hide}
          </button>
        )}
        {dirty && (
          <button type="button" onClick={() => setDraft(null)}>
            {w.undo}
          </button>
        )}
        {place && (
          <button type="button" className="ad-drop" disabled={busy} onClick={drop}>
            {w.drop}
          </button>
        )}
        <p role="status">{note || (dirty && !(now.name.trim() && now.text.trim()) ? w.needName : '')}</p>
      </footer>
    </form>
  )
}

/** The inscriptions: those that wait, those on the site, those put away. drafts: { id or 'new': fields } */
export default function Stones({ w, lang, places, open, drafts, setDrafts, call, onPlaces, search }) {
  const [kind, setKind] = useState('')
  const wanted = search.trim().toLowerCase()
  const of = (which) => places.filter((p) => !which || stateOf(p) === which)
  const no = readCode(search)
  const shown = of(kind).filter((p) => !wanted || (no && p.no === no) || [p.name, p.text, p.by, ...Object.values(p.more ?? {})].some((words) => words?.toLowerCase().includes(wanted)))
  const place = places.find(({ id }) => id === open)
  const editing = open === 'new' || Boolean(place)
  const setDraft = (draft) =>
    setDrafts((all) => {
      const { [open]: _, ...others } = all
      return draft ? { ...others, [open]: draft } : others
    })
  return (
    <div className={`ad-stones${editing ? ' is-open' : ''}`}>
      <div className="ad-list">
        <div className="ad-tabs">
          {['', 'waiting', 'approved', 'hidden'].map((which) => (
            <button key={which} type="button" aria-pressed={kind === which} onClick={() => setKind(which)}>
              {which ? w[`${which}Many`] : w.all} <small>{of(which).length}</small>
            </button>
          ))}
        </div>
        <ul>
          {shown.map((p) => (
            <li key={p.id}>
              <a className="ad-row" href={`#/admin/stones/${p.id}`} aria-current={p.id === open || undefined}>
                <span>
                  <b lang="ta">{p.name}</b>
                  <small>{[p.no && codeOf(p.no), !p.at && w.noPlace, p.by, day(p.made, lang)].filter(Boolean).join(' · ')}</small>
                </span>
                {drafts[p.id] && <i className="ad-dot" title={w.unsaved} />}
                <State w={w} place={p} />
                <Icon name="go" />
              </a>
            </li>
          ))}
        </ul>
        {!shown.length && <p className="ad-soft">{w.nothing}</p>}
      </div>
      {editing ? (
        <Editor key={open} w={w} lang={lang} place={place} draft={drafts[open]} setDraft={setDraft} call={call} onPlaces={onPlaces} />
      ) : (
        <div className="ad-card ad-none">
          <Icon name="stones" />
          <p>{w.choose}</p>
        </div>
      )}
    </div>
  )
}
