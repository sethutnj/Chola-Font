import { useEffect, useRef, useState } from 'react'
import logo from '../assets/logo.png'
import Icon from '../admin/Icon.jsx'
import Suggest, { SUGGEST } from '../admin/Suggest.jsx'
import { GROUPS, KEYS, LONGEST, TAGS, tagsOf } from '../details.js'
import { readCoordinates } from '../temple/near.js'
import { ask, failure, hasStore } from '../temple/store.js'
import { useTypingFit } from '../useTypingFit.js'
import PhotoField from './PhotoField.jsx'
import PickPlace from './PickPlace.jsx'
import Sent from './Sent.jsx'
import { addSent, readSent } from './sent.js'
import '../admin/admin.css'
import './volunteer.css'

// The site that has the database; the copy on GitHub cannot take anything in
const ONLINE = 'https://mathil.madhil.workers.dev/#/volunteer'
const DRAFT = 'madhil-volunteer'
const EMPTY = Object.fromEntries(['name', 'where', 'text', 'about', 'by', ...KEYS].map((key) => [key, '']))
const STEPS = ['இடம்', 'வாசகம்', 'விவரங்கள்', 'அனுப்புக']
const TITLES = ['கல்வெட்டு எங்கே உள்ளது?', 'கல்வெட்டில் என்ன எழுதியுள்ளது?', 'வேறு என்ன தெரியும்?', 'சரிபார்த்து அனுப்புக']

// What is written stays in this browser until it is sent, so a closed page loses nothing
function readDraft() {
  try {
    const kept = JSON.parse(localStorage.getItem(DRAFT))
    return Object.fromEntries(Object.entries(EMPTY).map(([key]) => [key, typeof kept?.[key] === 'string' ? kept[key] : '']))
  } catch {
    return EMPTY
  }
}
function keepDraft(form) {
  try {
    if (Object.values(form).some((words) => words.trim())) localStorage.setItem(DRAFT, JSON.stringify(form))
    else localStorage.removeItem(DRAFT)
  } catch {
    // Private windows may keep nothing
  }
}

/** How the inscription will look to others */
function Preview({ form }) {
  const facts = [form.spot, form.temple, form.town].map((words) => words.trim()).filter(Boolean)
  const time = [form.king, form.year].map((words) => words.trim()).filter(Boolean)
  return (
    <aside className="ad-card vo-look">
      <p className="ad-soft">தளத்தில் தோன்றும் விதம்</p>
      <h2 className={form.name.trim() ? '' : 'is-blank'}>{form.name.trim() || 'கல்வெட்டின் பெயர்'}</h2>
      {facts.length > 0 && <p>{facts.join(' · ')}</p>}
      {time.length > 0 && <p>{time.join(' · ')}</p>}
      <p className={`vo-words${form.text.trim() ? '' : ' is-blank'}`}>{form.text.trim() || 'கல்வெட்டு வாசகம் இங்கே வரும்'}</p>
      {tagsOf(form).length > 0 && (
        <ul>
          {tagsOf(form).map((tag, i) => (
            <li key={i} className="ad-pill">
              {tag}
            </li>
          ))}
        </ul>
      )}
      {form.by.trim() && <p className="ad-soft">தகவல் அளித்தவர்: {form.by.trim()}</p>}
    </aside>
  )
}

function Form() {
  const [form, setForm] = useState(readDraft)
  const [step, setStep] = useState(0)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [thanks, setThanks] = useState(false)
  // Too large to keep in the browser with the words
  const [photo, setPhoto] = useState(null)
  const [sent, setSent] = useState(readSent)
  const [looks, setLooks] = useState(false)
  const fields = useRef(null)
  useEffect(() => keepDraft(form), [form])
  // In braces: scrollTo gives back a promise in new browsers, which an effect must not
  useEffect(() => {
    fields.current?.scrollTo(0, 0)
  }, [step])

  const put = (some) => {
    setNote('')
    setForm((all) => ({ ...all, ...some }))
  }
  const at = readCoordinates(form.where)
  const missing = [
    [!form.name.trim() && 'கல்வெட்டின் பெயர்', 0],
    [!at && 'இடம்', 0],
    [!form.text.trim() && 'கல்வெட்டு வாசகம்', 1],
  ].filter(([words]) => words)
  const done = [Boolean(form.name.trim() && at), Boolean(form.text.trim()), KEYS.some((key) => form[key].trim()), false]

  const send = async () => {
    setBusy(true)
    setNote('')
    const { name, text, about, by } = Object.fromEntries(Object.entries(form).map(([key, words]) => [key, words.trim()]))
    const picture = photo && { photo: photo.words, train: photo.train }
    const got = await ask('places', 'POST', { name, text, about, by, at, ...picture, more: Object.fromEntries(KEYS.map((key) => [key, form[key].trim()])) })
    setBusy(false)
    if (got.status === 507) return setNote('படம் வைக்க இப்போது இடமில்லை. படத்தை நீக்கிவிட்டு அனுப்புக')
    if (!got.ok) return setNote(got.status === 400 || got.status >= 500 ? 'அனுப்ப முடியவில்லை. மீண்டும் முயலுக' : failure(got))
    // The same person may have more to tell
    setForm({ ...EMPTY, by })
    setPhoto(null)
    setStep(0)
    setSent(addSent(got.data, name))
    setThanks(true)
  }

  const field = (key, label, more = {}) => (
    <label key={key} className="ad-field">
      <span>{label}</span>
      {more.rows ? (
        <textarea value={form[key]} onChange={(event) => put({ [key]: event.target.value })} spellCheck={false} {...more} />
      ) : (
        <input value={form[key]} onChange={(event) => put({ [key]: event.target.value })} autoComplete="off" spellCheck={false} {...more} />
      )}
    </label>
  )
  const detail = ([key, label, , such]) => field(key, label, { list: SUGGEST[key] && `all-${key}`, maxLength: LONGEST, placeholder: such && `எ.கா. ${such}` })

  if (thanks) {
    return (
      <div className="ad-card vo-thanks">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12.500l4.500 4.500L19 7.500" />
        </svg>
        <h1 role="status">நன்றி! உங்கள் கல்வெட்டு வந்து சேர்ந்தது</h1>
        <p>நிர்வாகி சரிபார்த்த பின் அது வரைபடத்தில் தோன்றும்.</p>
        <button type="button" className="ad-main" onClick={() => setThanks(false)}>
          இன்னொரு கல்வெட்டு சேர்க்க
        </button>
        <button
          type="button"
          className="vo-mine"
          onClick={() => {
            setThanks(false)
            setLooks(true)
          }}
        >
          நான் அனுப்பியவை
        </button>
        <a href="#/map">வரைபடம் பார்க்க</a>
      </div>
    )
  }
  return (
    <>
      <header className="vo-side">
        <a className="vo-logo" href="#/">
          <img src={logo} alt="மதில்" />
        </a>
        <div>
          <h1>கல்வெட்டு சேர்க்க</h1>
          <p className="ad-soft">உங்களுக்குத் தெரிந்த கல்வெட்டை வரைபடத்தில் சேர்க்க உதவுங்கள்</p>
        </div>
        <nav aria-label="படிகள்">
          {STEPS.map((label, i) => (
            <button key={label} type="button" aria-current={step === i && !looks ? 'step' : undefined} className={done[i] ? 'is-done' : ''} onClick={() => (setLooks(false), setStep(i))}>
              <b>{done[i] && step !== i ? '✓' : i + 1}</b>
              <span>{label}</span>
            </button>
          ))}
        </nav>
        {sent.length > 0 && (
          <button type="button" className="vo-mine" aria-label={`நான் அனுப்பியவை: ${sent.length}`} aria-pressed={looks} onClick={() => setLooks(!looks)}>
            <b>
              <span>நான் </span>அனுப்பியவை
            </b>
            <small>{sent.length}</small>
          </button>
        )}
        <p className="ad-soft vo-note">நீங்கள் அனுப்புவதை நிர்வாகி சரிபார்த்த பின்னரே அது தளத்தில் தோன்றும்.</p>
      </header>
      {looks && <Sent sent={sent} onBack={() => setLooks(false)} />}
      <form
        className="ad-card ad-form"
        hidden={looks}
        onSubmit={(event) => {
          event.preventDefault()
          if (step < 3) setStep(step + 1)
          else if (!missing.length && form.by.trim() && !busy) send()
        }}
      >
        <header>
          <h2>{TITLES[step]}</h2>
          {step === 2 && <small>எல்லாம் விருப்பம்</small>}
        </header>
        <div className="ad-fields" ref={fields}>
          {step === 0 && (
            <>
              {field('name', 'கல்வெட்டின் பெயர் *', { maxLength: 120, placeholder: 'எ.கா. இரவி பாளூர் கல்வெட்டு' })}
              <PickPlace form={form} at={at} put={put} />
              {field('spot', 'எங்கே உள்ளது', { maxLength: LONGEST, placeholder: 'எ.கா. அம்மன் சந்நிதிக்குப் பின்புறம்' })}
            </>
          )}
          {step === 1 && (
            <>
              {field('text', 'கல்வெட்டு வாசகம் (இன்றைய தமிழ் எழுத்தில்) *', { rows: 6, maxLength: 20000, placeholder: 'கல்லில் உள்ளபடி எழுதுக' })}
              {field('about', 'விளக்கம்', { rows: 3, maxLength: 5000, placeholder: 'இந்தக் கல்வெட்டு எதைப் பற்றியது?' })}
              <PhotoField photo={photo} onPhoto={setPhoto} />
              <p className="ad-soft">நூலிலிருந்தோ வேறு தளத்திலிருந்தோ எடுத்திருந்தால், அதன் பெயரை அடுத்த படியில் “நூல் மேற்கோள்” பகுதியில் குறிப்பிடுக.</p>
            </>
          )}
          {step === 2 && (
            <>
              <Suggest />
              {GROUPS.map(({ name, label, fields: inside }, i) => {
                const own = inside.filter(([key]) => key !== 'spot')
                return (
                  <details key={name} className="ad-more" open={i === 0 || undefined}>
                    <summary>
                      {label[0]} <small>{own.filter(([key]) => form[key].trim()).length || ''}</small>
                    </summary>
                    <div>{own.map(detail)}</div>
                  </details>
                )
              })}
              {detail(TAGS)}
            </>
          )}
          {step === 3 && (
            <>
              {field('by', 'உங்கள் பெயர் (தளத்தில் தோன்றும்) *', { maxLength: 80, autoComplete: 'name' })}
              {missing.length > 0 && (
                <div className="vo-missing">
                  <p>இன்னும் தேவை:</p>
                  {missing.map(([words, where]) => (
                    <button key={words} type="button" onClick={() => setStep(where)}>
                      {words}
                      <Icon name="go" />
                    </button>
                  ))}
                </div>
              )}
              {photo && <img className="vo-chosen" src={`data:image/jpeg;base64,${photo.words}`} alt="கல்வெட்டின் படம்" />}
              <dl>
                {[
                  ['பெயர்', form.name],
                  ['இடம்', at && form.where],
                  ['வாசகம்', form.text],
                  ['விளக்கம்', form.about],
                  ...[...GROUPS.flatMap(({ fields: inside }) => inside), TAGS].map(([key, label]) => [label.replace(/ \(.*/, ''), form[key]]),
                ]
                  .filter(([, words]) => words?.trim())
                  .map(([label, words]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{words}</dd>
                    </div>
                  ))}
              </dl>
              <p className="ad-soft">
                அனுப்பும் விவரங்களை எப்படிப் பயன்படுத்துகிறோம்:{' '}
                <a href="#/privacy" target="_blank" rel="noopener">
                  தனியுரிமைக் கொள்கை
                </a>
              </p>
            </>
          )}
        </div>
        <footer>
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)}>
              முந்தையது
            </button>
          )}
          {step < 3 ? <button className="ad-main">அடுத்தது</button> : (
            <button className="ad-main" disabled={busy || missing.length > 0 || !form.by.trim()}>
              அனுப்புக
            </button>
          )}
          <p role="status">{note}</p>
        </footer>
      </form>
      <Preview form={form} />
    </>
  )
}

/** For volunteers: one inscription, step by step. It goes to the admins, who look at it before it is shown. */
export default function VolunteerPage() {
  const page = useRef(null)
  useTypingFit(page)
  return (
    <section className="ad vo" ref={page} lang="ta">
      {hasStore() ? (
        <Form />
      ) : (
        <div className="ad-card vo-thanks">
          <h1>கல்வெட்டு சேர்க்க</h1>
          <p>இந்தப் பக்கம் மதில் இணைய தளத்தில் மட்டும் இயங்கும்.</p>
          <a className="ad-main" href={ONLINE}>
            அங்கே செல்க
          </a>
        </div>
      )}
    </section>
  )
}
