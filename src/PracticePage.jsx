import { useRef, useState } from 'react'
import { isWide, newQuestions } from './letters.js'
import { text } from './texts.js'

const COUNTS = [6, 12, 24]

/** Chola letters to name in today's Tamil, each from three choices. */
export default function PracticePage() {
  const [count, setCount] = useState(12)
  const [questions, setQuestions] = useState(() => newQuestions(12))
  const [answers, setAnswers] = useState({})
  // The answers as they stood when they were checked
  const [checked, setChecked] = useState(null)
  const [shown, setShown] = useState(false)
  const cards = useRef(null)

  function start(next) {
    setCount(next)
    setQuestions(newQuestions(next))
    setAnswers({})
    setChecked(null)
    setShown(false)
    cards.current.scrollTop = 0
  }

  const score = checked ? questions.filter(({ letter }, i) => checked[i] === letter).length : 0

  return (
    <section className="lesson practice" aria-label="பயிற்சி">
      <header>
        <h1>{text('practice.title')}</h1>
        <a className="lesson-go back" href="#/learn">
          <svg viewBox="0 0 32 24" aria-hidden="true">
            <path d="M30 12H3M12 4l-9 8 9 8" />
          </svg>
          எழுத்துகளைக் கற்க
        </a>
      </header>
      <div className="lesson-bar">
        <p className="lesson-hint">{text('practice.hint')}</p>
        <div className="counts" role="group" aria-label="எத்தனை எழுத்துகள்">
          <span>எழுத்துகள்</span>
          <div className="count-bar" style={{ '--at': COUNTS.indexOf(count) }}>
            {COUNTS.map((n) => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => start(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="cards" ref={cards} tabIndex={-1}>
        {questions.map(({ letter, choices }, i) => {
          // A changed answer waits to be checked again
          const judged = checked && answers[i] === checked[i]
          const mark = judged ? (checked[i] === letter ? 'right' : 'wrong') : undefined
          return (
            <div key={letter} className="card" data-mark={mark} role="group" aria-label={`எழுத்து ${i + 1}`}>
              <b aria-hidden="true">{letter}</b>
              {shown ? (
                <strong>{letter}</strong>
              ) : (
                <div className="choices">
                  {choices.map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      className={isWide(choice) ? 'wide' : undefined}
                      aria-pressed={answers[i] === choice}
                      onClick={() => setAnswers((all) => ({ ...all, [i]: choice }))}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              )}
              {mark && (
                <svg viewBox="0 0 24 24" role="img" aria-label={mark === 'right' ? 'சரி' : 'தவறு'}>
                  <path d={mark === 'right' ? 'M4 12.500l5.500 5.500L20 6.500' : 'M6 6l12 12M18 6L6 18'} />
                </svg>
              )}
            </div>
          )
        })}
      </div>
      <footer>
        <p role="status">{checked && `சரியானவை: ${score} / ${questions.length}`}</p>
        <button type="button" className="main" disabled={shown} onClick={() => setChecked(answers)}>சரிபார்க்க</button>
        <button type="button" disabled={shown} onClick={() => setShown(true)}>விடைகளைக் காட்டுக</button>
        <button type="button" onClick={() => start(count)}>மீண்டும் தொடங்குக</button>
      </footer>
    </section>
  )
}
