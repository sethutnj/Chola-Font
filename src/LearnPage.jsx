import { useRef, useState } from 'react'
import { CONSONANTS, GRANTHA, ROWS, VOWELS, isWide, rowOf } from './letters.js'
import { countDownload } from './temple/store.js'
import { text } from './texts.js'

const GROUPS = [
  ['உயிர்', VOWELS],
  ['உயிர்மெய்', CONSONANTS],
  ['கிரந்தம்', GRANTHA],
]
// A row leaves out its plain letter, which is seen among the consonants
const lettersOf = (group) =>
  GROUPS.find(([name]) => name === group)?.[1] ?? rowOf(group).filter((letter) => letter !== group)

// Kept while the site is open, so coming back from the practice page finds the same place
let lastGroup = 'உயிர்'

/** Each letter of today with its Chola shape. A consonant opens its row. */
export default function LearnPage() {
  // One of the groups, or the consonant whose row is open
  const [group, setGroup] = useState(lastGroup)
  const chips = useRef({})
  const letters = lettersOf(group)
  const inRow = ROWS.includes(group)

  function open(name) {
    lastGroup = name
    setGroup(name)
    chips.current[name].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }

  const chip = (name, label) => (
    <button
      key={name}
      type="button"
      ref={(el) => {
        chips.current[name] = el
      }}
      aria-label={label}
      aria-pressed={group === name}
      onClick={() => open(name)}
    >
      {name}
    </button>
  )

  return (
    <section className="lesson" aria-label="கற்க">
      <header>
        <h1>{text('learn.title')}</h1>
        <a className="lesson-go main" href="#/practice">
          பயிற்சி செய்க
          <svg viewBox="0 0 32 24" aria-hidden="true">
            <path d="M2 12h27M20 4l9 8-9 8" />
          </svg>
        </a>
      </header>
      <div className="groups" role="group" aria-label="எழுத்து வரிசைகள்">
        {GROUPS.map(([name]) => chip(name))}
        {ROWS.map((letter) => chip(letter, `${letter} வரிசை`))}
      </div>
      <div className="lesson-bar">
        <a className="print-cards" href={`${import.meta.env.BASE_URL}RaviBalur-Letter-Cards.pdf`} target="_blank" rel="noopener" onClick={() => countDownload('cards')}>
          எழுத்து அட்டைகள் (PDF)
        </a>
      </div>
      <div className={letters.length > 15 ? 'cards many' : 'cards'}>
        {letters.map((letter) => {
          const look = isWide(letter) ? 'card wide' : 'card'
          const shapes = (
            <>
              <small>{letter}</small>
              <b aria-hidden="true">{letter}</b>
            </>
          )
          return !inRow && ROWS.includes(letter) ? (
            <button
              key={letter}
              type="button"
              className={look}
              aria-label={`${letter} வரிசை`}
              onClick={() => {
                open(letter)
                chips.current[letter].focus({ preventScroll: true })
              }}
            >
              {shapes}
            </button>
          ) : (
            <div key={letter} className={look}>
              {shapes}
            </div>
          )
        })}
      </div>
    </section>
  )
}
