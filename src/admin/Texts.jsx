import { useEffect, useRef, useState } from 'react'
import { FIELDS, SETS, isChanged, setKept, text, wrongText } from '../texts.js'
import Icon from './Icon.jsx'
import { wentWrong } from './words.js'

/** The page as its words will stand on it: its title, its paragraphs, and small things as small lines */
function Preview({ fields, valueOf }) {
  return (
    <div className="ad-page" lang="ta">
      {fields.map(({ key, max, tall, is }, i) => {
        const value = valueOf(key).trim()
        if (!value || is === 'link') return null
        if (key === 'enter.words') return <p key={key} className="ad-chips">{value.split('\n').filter(Boolean).map((word, n) => <span key={n}>{word}</span>)}</p>
        if (i === 0 && !tall) return <h3 key={key}>{value}</h3>
        return <p key={key} className={tall && max > 80 ? undefined : 'is-line'}>{value}</p>
      })}
    </div>
  )
}

/** The words of the pages. drafts: { key: { value, seen } }, kept by the panel so that nothing is lost on the way */
export default function Texts({ w, lang, page, drafts, setDrafts, call, search }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const valueOf = (key) => drafts[key]?.value ?? text(key)
  const dirty = (key) => key in drafts && drafts[key].value.trim() !== text(key)
  const wanted = search.trim().toLowerCase()
  const sets = SETS.filter(
    ({ page, fields }) =>
      !wanted || [w.pages[page], ...fields.flatMap(({ key, label }) => [label[lang], valueOf(key)])].some((words) => words.toLowerCase().includes(wanted)),
  )
  const set = SETS.find((s) => s.page === page) ?? sets[0] ?? SETS[0]
  // On phones the pages stand in a row that scrolls
  const pages = useRef(null)
  useEffect(() => {
    pages.current.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [set.page])
  const keys = set.fields.map(({ key }) => key)
  const changed = keys.filter(dirty)
  const wrong = Object.fromEntries(changed.map((key) => [key, wrongText(key, drafts[key].value)]))

  const write = (key, value) => {
    setNote('')
    setDrafts((all) => ({ ...all, [key]: { value, seen: all[key]?.seen ?? text(key) } }))
  }
  const forget = (gone) => setDrafts((all) => Object.fromEntries(Object.entries(all).filter(([key]) => !gone.includes(key))))
  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    const sent = Object.fromEntries(changed.map((key) => [key, drafts[key].value.trim()]))
    const got = await call(`admin/texts/${set.page}`, 'PUT', { values: sent, seen: Object.fromEntries(changed.map((key) => [key, drafts[key].seen])) })
    setBusy(false)
    if (got.ok) {
      setKept(got.data)
      forget(changed)
      return setNote(w.saved)
    }
    setNote(wentWrong(w, got))
    if (got.status !== 409) return
    // The other's words become the ones before; saving again keeps one's own
    const now = await call('admin/texts')
    if (!now.ok) return
    setKept(now.data)
    setDrafts((all) => Object.fromEntries(Object.entries(all).map(([key, draft]) => [key, changed.includes(key) ? { ...draft, seen: text(key) } : draft])))
  }

  return (
    <div className="ad-texts">
      <nav className="ad-pages" ref={pages} aria-label={w.texts}>
        {sets.map(({ page, fields }) => (
          <a key={page} href={`#/admin/texts/${page}`} aria-current={page === set.page ? 'page' : undefined} onClick={() => setNote('')}>
            <span>
              {w.pages[page]}
              <small>
                {fields.length} {fields.length === 1 ? w.textsOne : w.textsMany}
              </small>
            </span>
            {fields.some(({ key }) => dirty(key)) ? <i className="ad-dot" title={w.unsaved} /> : <Icon name="go" />}
          </a>
        ))}
        {!sets.length && <p className="ad-soft">{w.nothing}</p>}
      </nav>
      <form className="ad-card ad-form" key={set.page} onSubmit={save}>
        <header>
          <h2>{w.pages[set.page]}</h2>
          {changed.length > 0 && (
            <span className="ad-pill">
              <i className="ad-dot" />
              {w.unsaved}
            </span>
          )}
        </header>
        <div className="ad-fields">
          {set.fields.map(({ key, label, tall, max, is }) => {
            const how = {
              value: valueOf(key),
              lang: 'ta',
              'aria-invalid': wrong[key] ? true : undefined,
              onChange: (event) => write(key, event.target.value),
              autoComplete: 'off',
              spellCheck: false,
            }
            return (
              <div key={key} className="ad-field">
                <label>
                  <span>{label[lang]}</span>
                  {tall ? <textarea {...how} rows={max > 1000 ? 6 : 2} /> : <input {...how} inputMode={is === 'email' ? 'email' : is === 'link' ? 'url' : undefined} />}
                </label>
                <p>
                  <span role="alert">{wrong[key] && (wrong[key] === 'long' ? `${w.long} (${valueOf(key).trim().length} / ${max})` : w[wrong[key]])}</span>
                  {(isChanged(key) || dirty(key)) && valueOf(key) !== FIELDS.get(key).value && (
                    <button type="button" onClick={() => write(key, FIELDS.get(key).value)}>
                      {w.first}
                    </button>
                  )}
                </p>
              </div>
            )
          })}
        </div>
        <footer>
          <button className="ad-main" disabled={busy || !changed.length || Object.values(wrong).some(Boolean)}>
            {w.save}
          </button>
          {changed.length > 0 && (
            <button type="button" onClick={() => forget(changed)}>
              {w.undo}
            </button>
          )}
          <p role="status">{note}</p>
          <a className="ad-open" href={`#/${{ home: '', menu: 'about' }[set.page] ?? set.page}`} target="_blank" rel="noopener" aria-label={w.open} title={w.open}>
            <Icon name="site" />
          </a>
        </footer>
      </form>
      <section className="ad-card ad-preview" aria-label={w.preview}>
        <h2>{w.preview}</h2>
        <Preview fields={set.fields} valueOf={valueOf} />
      </section>
    </div>
  )
}
