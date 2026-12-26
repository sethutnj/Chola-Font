import { useEffect, useState } from 'react'

const letters = new Intl.Segmenter('ta', { granularity: 'grapheme' })

// Splits the title into words of whole Tamil letters, numbered from the start
function split(text) {
  let count = 0
  return text.split(' ').map((word) =>
    [...letters.segment(word)].map(({ segment }) => ({ letter: segment, at: count++ })),
  )
}

// Once for each visit, also when the page is left and opened again
let played = false

/**
 * A title that opens in Chola letters, turns once, letter by letter, into today's and
 * stays so. `still` ends the change early. The whole title leads to `href`.
 */
export default function ChangingTitle({ text, still, href }) {
  const [rest, setRest] = useState(played ? 'done' : '')
  if (still && !rest) setRest('settling')

  useEffect(() => {
    if (rest) played = true
  }, [rest])

  const ended = ({ animationName, target }) => {
    const last = target.style.getPropertyValue('--at') === String(text.split(' ').flatMap((word) => [...letters.segment(word)]).length - 1)
    if (animationName === 'settle' || (animationName === 'letter-now' && last)) setRest('done')
  }

  return (
    <h1 className={`changing ${rest}`} onAnimationEnd={ended}>
      <a href={href} aria-label={text}>
      {split(text).map((word, i) => (
        <span key={i} aria-hidden="true">
          {i > 0 && ' '}
          <span className="changing-word">
            {['then', 'now'].map((age) => (
              <span key={age} className={age}>
                {word.map(({ letter, at }) => (
                  <i key={at} style={{ '--at': at }}>{letter}</i>
                ))}
              </span>
            ))}
          </span>
        </span>
      ))}
      </a>
    </h1>
  )
}
