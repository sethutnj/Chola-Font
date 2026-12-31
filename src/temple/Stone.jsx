import letters from '../letterOutlines.js'
import { BLOCKS, SIGNS } from './stones.js'

// The letter இ of the Ravi Balur font
const LETTER = letters.find(([name]) => name === 'இ').at(-1)

/** The colours every stone shares; once on a page */
export function StoneColours() {
  return (
    <svg className="stone-colours" width="0" height="0" aria-hidden="true">
      <linearGradient id="stone-day" x1="0" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#dedad1" />
        <stop offset="0.5" stopColor="#bbb5a9" />
        <stop offset="1" stopColor="#99938a" />
      </linearGradient>
      <linearGradient id="stone-night" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#5d5a5a" />
        <stop offset="1" stopColor="#2b2a2e" />
      </linearGradient>
      <linearGradient id="stone-cut" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a2723" />
        <stop offset="1" stopColor="#575148" />
      </linearGradient>
      <linearGradient id="stone-gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff6c9" />
        <stop offset="1" stopColor="#ffb42b" />
      </linearGradient>
      <radialGradient id="stone-pool">
        <stop offset="0" stopColor="#ff9d1e" stopOpacity="0.75" />
        <stop offset="1" stopColor="#ff9d1e" stopOpacity="0" />
      </radialGradient>
      {/* The grain of the granite, and the short marks of the chisel */}
      <pattern id="stone-grain" width="23" height="19" patternUnits="userSpaceOnUse">
        <g fill="#4d483f" opacity="0.42">
          <circle cx="3" cy="4" r="0.8" />
          <circle cx="13" cy="2" r="0.5" />
          <circle cx="19" cy="9" r="0.9" />
          <circle cx="8" cy="12" r="0.6" />
          <circle cx="15" cy="16" r="0.7" />
          <circle cx="2" cy="17" r="0.5" />
        </g>
        <g fill="#fff" opacity="0.55">
          <circle cx="6" cy="7" r="0.7" />
          <circle cx="16" cy="5" r="0.5" />
          <circle cx="11" cy="16.500" r="0.6" />
          <circle cx="21" cy="14" r="0.5" />
        </g>
      </pattern>
    </svg>
  )
}

function Sign({ name }) {
  const { fill, letter } = SIGNS[name]
  return letter ? (
    <path transform="translate(32 32) scale(0.047 -0.047) translate(-395 106)" d={LETTER} />
  ) : (
    <path fillRule="evenodd" d={fill} />
  )
}

/** A granite block with a sign cut in it. When its button is the chosen one, the stone darkens and the sign glows as if a lamp burnt inside */
export default function Stone({ name }) {
  const block = BLOCKS[name]
  return (
    <svg className="stone" viewBox="0 0 64 66" aria-hidden="true">
      <path className="stone-side" d={block} transform="translate(0 4)" />
      <g className="stone-day">
        <path d={block} fill="url(#stone-day)" />
        <path d={block} fill="url(#stone-grain)" />
        <path className="stone-edge" d={block} transform="translate(3.200 3.200) scale(0.900)" />
        <g className="stone-light" transform="translate(1.300 1.500)">
          <Sign name={name} />
        </g>
        <g className="stone-cut">
          <Sign name={name} />
        </g>
      </g>
      <g className="stone-lit">
        <path d={block} fill="url(#stone-night)" />
        <path d={block} fill="url(#stone-grain)" opacity="0.5" />
        <circle className="stone-pool" cx="32" cy="33" r="29" fill="url(#stone-pool)" />
        <g className="stone-gold">
          <Sign name={name} />
        </g>
      </g>
      <g className="stone-dust">
        <circle cx="18" cy="44" r="1.500" />
        <circle cx="27" cy="50" r="1.100" />
        <circle cx="35" cy="46" r="1.700" />
        <circle cx="42" cy="51" r="1.200" />
        <circle cx="48" cy="43" r="1.400" />
      </g>
    </svg>
  )
}
