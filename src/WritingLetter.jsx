import { useEffect, useState } from 'react'
import { shuffle } from './shuffle.js'

/**
 * A large letter that a line draws, fills with ink and gives way to another one. The order
 * is random, and every letter comes once before any comes again.
 * The timing is in the CSS (.writing); the end of its last animation brings the next letter,
 * so it rests while the page is not in sight. The small one is for phones.
 */
export default function WritingLetter({ small }) {
  const [letters, setLetters] = useState(null)
  const [at, setAt] = useState(0)

  useEffect(() => {
    let gone = false
    import('./letterOutlines.js').then((file) => !gone && setLetters(shuffle(file.default)))
    return () => {
      gone = true
    }
  }, [])

  if (!letters) return null
  const [letter, left, top, side, outline] = letters[at]
  const next = (event) => {
    if (event.target !== event.currentTarget) return
    if (at + 1 < letters.length) return setAt(at + 1)
    // The one just drawn never comes first
    const mixed = shuffle(letters)
    if (mixed[0] === letters[at]) mixed.push(mixed.shift())
    setLetters(mixed)
    setAt(0)
  }

  return (
    <svg
      key={letter}
      className={small ? 'writing small' : 'writing'}
      viewBox={`${left} ${top} ${side} ${side}`}
      aria-hidden="true"
      onAnimationEnd={next}
    >
      <path className="ink" d={outline} />
      <path className="line" d={outline} pathLength="1" strokeWidth={side * 0.009} />
    </svg>
  )
}
