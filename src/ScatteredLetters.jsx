import { useEffect, useRef, useState } from 'react'
import { shuffle } from './shuffle.js'

const between = (low, high) => low + Math.random() * (high - low)

/** Places for 7 or 8 letters, in % of the area: uneven rows, so that no two lie on each other */
function places() {
  const rows = shuffle(shuffle([[3, 2, 2], [3, 2, 3]])[0])
  return rows.flatMap((count, row) => {
    const parts = Array.from({ length: count }, () => between(0.75, 1.25))
    const all = parts.reduce((a, b) => a + b)
    let left = 0
    return parts.map((part) => {
      const place = { left, top: (row * 100) / 3, width: (part / all) * 100, height: 100 / 3 }
      left += place.width
      return place
    })
  })
}

/** How one letter lies in its place, and when and how fast it is drawn */
function pose({ left, top, width, height }, wait) {
  const size = between(0.58, 0.95)
  return {
    left: `${left + width * between(0, 1 - size)}%`,
    top: `${top + height * between(0, 1 - size)}%`,
    width: `${width * size}%`,
    height: `${height * size}%`,
    transform: `rotate(${between(-28, 28)}deg) skewX(${between(-14, 14)}deg)`,
    '--wait': `${wait}s`,
    '--pace': between(0.8, 1.5),
  }
}

/**
 * Letters all over the right side of the download page. Each draws itself in its own time,
 * tilted its own way, and then another letter comes in its place. No letter is there twice.
 */
export default function ScatteredLetters() {
  const [shown, setShown] = useState(null)
  const rest = useRef([])

  useEffect(() => {
    let gone = false
    import('./letterOutlines.js').then((file) => {
      if (gone) return
      const letters = shuffle(file.default)
      const spots = places()
      const waits = shuffle(spots.map((_, i) => i * 0.8 + between(0, 0.6)))
      rest.current = letters.slice(spots.length)
      setShown(spots.map((place, i) => ({ place, letter: letters[i], style: pose(place, waits[i]) })))
    })
    return () => {
      gone = true
    }
  }, [])

  if (!shown) return null

  // The letter that goes joins the end of the line, a little mixed, and the first one waiting comes
  const next = (event, i) => {
    if (event.target !== event.currentTarget) return
    const letter = rest.current.shift()
    rest.current.splice(Math.floor(between(8, rest.current.length + 1)), 0, shown[i].letter)
    const { place } = shown[i]
    const style = pose(place, between(0.2, 2.5))
    setShown((now) => now.map((one, k) => (k === i ? { place, letter, style } : one)))
  }

  return (
    <div className="letters" aria-hidden="true">
      {shown.map(({ letter: [name, left, top, side, outline], style }, i) => (
        <svg
          key={name}
          className="writing"
          style={style}
          viewBox={`${left} ${top} ${side} ${side}`}
          onAnimationEnd={(event) => next(event, i)}
        >
          <path className="ink" d={outline} />
          <path className="line" d={outline} pathLength="1" strokeWidth={side * 0.014} />
        </svg>
      ))}
    </div>
  )
}
