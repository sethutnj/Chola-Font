import { useId } from 'react'
import { STEP } from './age.js'

/**
 * The years of the inscriptions, over their list: a hill where there are many, how many of each century, and two handles.
 * ages: as agesOf() has them; span: the chosen [first, last], or null for all; many: how many are of it; onDone: a handle was let go
 */
export default function Timeline({ ages: { from, to, centuries, hill }, span, many, onSpan, onDone }) {
  const id = useId()
  const wide = to - from
  const [first, last] = span ?? [from, to]
  // The handles stand on full tens, a century begins with the year after one
  const [low, high] = [Math.floor(first / STEP) * STEP, last]
  const part = (year) => `${((year - from) / wide) * 100}%`
  const line = `M0 100L${hill.map(([year, n]) => `${year - from} ${(100 - n * 94).toFixed(1)}`).join('L')}L${wide} 100z`
  const take = (a, b) => onSpan(a <= from && b >= to ? null : [a, b])
  const done = { onPointerUp: onDone, onKeyUp: onDone }
  return (
    <div className={`map-eras${span ? ' is-set' : ''}`} role="group" aria-label="காலம் வாரியாக">
      <p>
        <span>காலம்</span> <strong>{span ? `${first} – ${last}` : 'அனைத்தும்'}</strong>
        <small aria-live="polite">{many === 1 ? '1 கல்வெட்டு' : `${many} கல்வெட்டுகள்`}</small>
        {span && (
          <button type="button" aria-label="எல்லாக் காலமும்" onClick={() => onDone(onSpan(null))}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 7l10 10M17 7L7 17" />
            </svg>
          </button>
        )}
      </p>
      <div className="map-ages">
        {centuries.map(({ c, many: own }) => {
          const whole = [c * 100 - 99, c * 100]
          const only = span?.[0] === whole[0] && span[1] === whole[1]
          return (
            <button
              key={c}
              type="button"
              disabled={!own}
              className={own && first <= whole[1] && last >= whole[0] ? 'is-in' : undefined}
              aria-pressed={only}
              aria-label={`${c} ஆம் நூற்றாண்டு, ${own} கல்வெட்டு`}
              onClick={() => onDone(onSpan(only ? null : whole))}
            >
              {own || '·'}
            </button>
          )
        })}
      </div>
      <div className="map-hill">
        <svg viewBox={`0 0 ${wide} 100`} preserveAspectRatio="none" aria-hidden="true">
          <clipPath id={id}>
            <rect x={low - from} width={high - low} height="100" />
          </clipPath>
          <path d={line} />
          <path d={line} className="is-in" clipPath={`url(#${id})`} />
        </svg>
        <i style={{ left: part(low), right: `calc(100% - ${part(high)})` }} />
        <input
          type="range"
          aria-label="தொடக்க ஆண்டு"
          min={from}
          max={to}
          step={STEP}
          value={low}
          // Both at the far end: this one must be free to go back
          className={low > (from + to) / 2 ? 'is-over' : undefined}
          onChange={(event) => take(Math.min(Number(event.target.value), high - STEP), last)}
          {...done}
        />
        <input type="range" aria-label="முடிவு ஆண்டு" min={from} max={to} step={STEP} value={high} onChange={(event) => take(first, Math.max(Number(event.target.value), low + STEP))} {...done} />
      </div>
      <div className="map-ends" aria-hidden="true">
        <span>{from}</span>
        {centuries.slice(1).map(({ c }) => (
          <i key={c} style={{ left: part(c * 100 - 100) }} />
        ))}
        <span>{to}</span>
      </div>
    </div>
  )
}
