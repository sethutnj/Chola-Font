import { useEffect, useState } from 'react'

/**
 * A large letter that a line draws, fills with ink and gives way to the next one, from அ to ன.
 * The timing is in the CSS (.writing); the end of its last animation brings the next letter,
 * so it rests while the page is not in sight. The small one is for phones.
 */
export default function WritingLetter({ small }) {
  const [letters, setLetters] = useState(null)
  const [at, setAt] = useState(0)

  useEffect(() => {
    let gone = false
    import('./letterOutlines.js').then((file) => !gone && setLetters(file.default))
    return () => {
      gone = true
    }
  }, [])

  if (!letters) return null
  const [letter, left, top, side, outline] = letters[at]
  const next = (event) => {
    if (event.target === event.currentTarget) setAt((at + 1) % letters.length)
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
