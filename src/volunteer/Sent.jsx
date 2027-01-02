import { useEffect, useState } from 'react'
import Icon from '../admin/Icon.jsx'
import { codeOf } from '../temple/number.js'
import { ask, failure } from '../temple/store.js'

const STATES = { waiting: 'சரிபார்ப்பில் உள்ளது', approved: 'வரைபடத்தில் உள்ளது', no: 'ஏற்கப்படவில்லை' }
const DOTS = { waiting: 'waiting', approved: 'approved', no: 'hidden' }

/** What became of the inscriptions sent from this browser */
export default function Sent({ sent, onBack }) {
  const [states, setStates] = useState(null)
  const [note, setNote] = useState('')
  useEffect(() => {
    if (!sent.length) return
    let open = true
    ask(`sent/${sent.map(({ id }) => id).join()}`).then((got) => {
      if (!open) return
      if (got.ok) setStates(got.data)
      else setNote(got.status === 0 ? failure(got) : 'நிலையை அறிய முடியவில்லை. மீண்டும் முயலுக')
    })
    return () => {
      open = false
    }
  }, [sent])
  return (
    <section className="ad-card ad-form">
      <header>
        <button type="button" className="vo-back" aria-label="படிவத்துக்குத் திரும்ப" onClick={onBack}>
          <Icon name="back" />
        </button>
        <h2>நான் அனுப்பியவை</h2>
      </header>
      <div className="ad-fields">
        {note && (
          <p className="ad-wrong" role="alert">
            {note}
          </p>
        )}
        <ul className="vo-sent">
          {sent.map(({ id, no, name, time }) => {
            const state = states?.[id]
            const row = (
              <>
                <span>
                  <b>{name}</b>
                  <small>{new Date(time).toLocaleDateString('ta-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
                </span>
                {state && (
                  <span className="ad-pill">
                    <i className={`ad-dot is-${DOTS[state]}`} />
                    {STATES[state]}
                  </span>
                )}
              </>
            )
            return (
              <li key={id}>
                {state === 'approved' ? (
                  <a className="ad-row" href={`#/map/${no ? codeOf(no) : id}`}>
                    {row}
                  </a>
                ) : (
                  <div className="ad-row">{row}</div>
                )}
              </li>
            )
          })}
        </ul>
        <p className="ad-soft">இந்த உலாவியிலிருந்து அனுப்பியவை மட்டும் இங்கே தெரியும்.</p>
      </div>
    </section>
  )
}
