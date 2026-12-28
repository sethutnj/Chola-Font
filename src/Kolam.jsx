// The creeper (கொடி) of the border: a waving stem with a tendril curling into every bend.
// Drawn from the outer end (0) to the tip (LONG), 42 high.
const TURN = 46
// Enough for the widest screens; an even number, so the tip always bends the same way
const TURNS = 56
const LONG = TURN * TURNS
const MIDDLE = 21

const n = (value) => value.toFixed(1)

function grow(tip) {
  let stem = `M0 ${MIDDLE}`
  let curls = ''
  let leaves = ''
  const dots = []

  for (let i = 0; i < TURNS; i++) {
    // It grows finer over the last bends, as many as `tip`
    const size = Math.min(1, (TURNS - i) / tip)
    const side = i % 2 ? -1 : 1
    const x = i * TURN
    const bend = MIDDLE + side * 9 * size
    stem += `Q${n(x + TURN / 2)} ${n(MIDDLE + side * 18 * size)} ${x + TURN} ${MIDDLE}`

    const from = 13 * size
    for (let step = 0; step <= 36; step++) {
      const part = step / 36
      const angle = side * (Math.PI / 2 - part * Math.PI * 3.1)
      const r = from * (1 - 0.82 * part)
      const cx = x + TURN / 2 + r * Math.cos(angle)
      const cy = bend - side * from + r * Math.sin(angle)
      curls += `${step ? 'L' : 'M'}${n(cx)} ${n(cy)}`
    }

    const l = (length, across) => `${n(length * size)} ${n(side * across * size)}`
    leaves += `M${n(x + TURN / 2 - 9 * size)} ${n(bend - side * size)}c${l(1, 7)} ${l(7, 10)} ${l(14, 8)} ${l(-3, -6)} ${l(-7, -8)} ${l(-14, -8)}z`
    if (i < TURNS - 1) dots.push([x + TURN, MIDDLE + side * 13 * size, 1.7 * size])
  }
  return { stem, curls, leaves, dots }
}

const LONG_TIP = grow(4.5)
const SHORT_TIP = grow(2)

function Creeper({ edge, lines }) {
  const top = edge === 'top'
  const { stem, curls, leaves, dots } = lines
  return (
    <svg
      className={`kolam ${edge}`}
      viewBox={`0 0 ${LONG} 42`}
      preserveAspectRatio={top ? 'xMinYMid slice' : 'xMaxYMid slice'}
      aria-hidden="true"
    >
      <g transform={top ? `translate(${LONG} 0) scale(-1 1)` : undefined}>
        <path d={stem} />
        <path d={curls} />
        <path d={leaves} />
        {dots.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} />
        ))}
      </g>
    </svg>
  )
}

/** Kolam border: along the top from the banana leaf to the middle, along the foot from the elephant to near the figure. */
export default function Kolam() {
  return (
    <>
      <Creeper edge="top" lines={LONG_TIP} />
      <Creeper edge="foot" lines={LONG_TIP} />
      {/* Upright phones and tablets have only a short gap there */}
      <Creeper edge="foot short" lines={SHORT_TIP} />
    </>
  )
}
