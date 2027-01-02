import coin from '../assets/kings/rajaraja-1.webp'
import letters from '../letterOutlines.js'
import Gopuram from './Gopuram.jsx'

// The four great buttons: a pin, an inscription, a gopuram and a king's coin, standing on a garden seen at a slant. Their colours
// are in index.css; pale until their button is the chosen one

// The letter இ of the Ravi Balur font
const LETTER = letters.find(([name]) => name === 'இ').at(-1)

// The garden is a square of 1 by 1: u goes up to the right, v down to the right
const at = (u, v) => [3 + 36 * u + 36 * v, 50 - 20 * u + 20 * v]
const plot = (u0, v0, u1, v1) => `M${[at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)].join('L')}z`

function Tree({ u, v }) {
  return (
    <g transform={`translate(${at(u, v)}) scale(0.9)`}>
      <ellipse cx="1" rx="4" ry="1.5" fill="#0003" />
      <path d="M-0.8 0v-5h1.6v5z" fill="#7a5330" />
      <circle cy="-8" r="4.2" fill="var(--tree)" />
      <circle cx="-1.2" cy="-9.3" r="1.8" fill="#fff" opacity="0.25" />
    </g>
  )
}

const GROUND = {
  here: (
    <>
      <path d={plot(0, 0, 0.42, 0.42)} fill="var(--lawn)" />
      <path d={plot(0.42, 0, 0.58, 1) + plot(0, 0.42, 1, 0.58)} fill="var(--road)" />
    </>
  ),
  stone: (
    <>
      <path d={plot(0, 0, 1, 1)} fill="var(--lawn)" />
      <path d={plot(0.42, 0, 0.58, 1)} fill="var(--road)" />
    </>
  ),
  temple: (
    <>
      <path d={plot(0, 0, 1, 1)} fill="var(--lawn)" />
      <path d={plot(0.13, 0.13, 0.87, 0.87)} fill="var(--court)" stroke="var(--wall)" strokeWidth="2.6" strokeLinejoin="round" />
    </>
  ),
  king: (
    <>
      <path d={plot(0, 0, 1, 1)} fill="var(--lawn)" />
      <path d={plot(0.2, 0.2, 0.8, 0.8)} fill="var(--court)" stroke="var(--wall)" strokeWidth="2" strokeLinejoin="round" />
    </>
  ),
}

const TREES = {
  here: [[0.22, 0.2], [0.78, 0.8]],
  stone: [[0.24, 0.1], [0.8, 0.86]],
  temple: [[0.4, 0.05], [0.95, 0.6]],
  king: [[0.08, 0.1], [0.95, 0.72]],
}

const STANDS = {
  here: (
    <>
      <ellipse cx="39" cy="54" rx="14" ry="7" fill="#1a86ee" opacity="0.25" />
      <ellipse cx="39" cy="54" rx="7" ry="3.5" fill="#1a86ee" opacity="0.35" />
      <path d="M39 54C29 40 24 34 24 26a15 15 0 0 1 30 0C54 34 49 40 39 54z" fill="#1a86ee" />
      <path d="M39 54C49 40 54 34 54 26a15 15 0 0 0-13-14.9C49 16 48 34 39 54z" fill="#0b5fb5" opacity="0.45" />
      <circle cx="39" cy="26" r="6" fill="#fff" />
    </>
  ),
  stone: (
    <g transform="translate(39 41) scale(1.08)">
      <ellipse cx="2" cy="19" rx="17" ry="4.5" fill="#0003" />
      <path d="M14 19L15-9Q14-20 2-21L6-23Q18-22 19-11L18 17z" fill="#857b6b" />
      <path d="M-14 19L-15-9Q-14-20 0-21Q14-20 15-9L14 19z" fill="var(--slab)" />
      <path d="M-9 12h4v1.300h-4zM-3.500 12h6v1.300h-6zM4 12h5v1.300h-5zM-9 15.400h6v1.300h-6zM-1.500 15.400h7v1.300h-7z" fill="#6f6657" />
      <path transform="translate(0 -3.500) scale(0.027 -0.027) translate(-395 106)" d={LETTER} fill="#3a3024" />
    </g>
  ),
  temple: <Gopuram />,
  king: (
    <>
      <ellipse cx="40" cy="57" rx="15" ry="5" fill="#0003" />
      <image href={coin} x="15" y="6" width="49" height="50" />
    </>
  ),
}

/** What a button leads to, on its garden; bare: without the garden, to stand on a map */
export default function Model({ name, bare = false }) {
  return (
    <svg className="model" viewBox={bare ? '14 8 50 56' : '0 4 78 76'} aria-hidden="true">
      {!bare && (
        <>
          <path d="M3 50L39 70L75 50V59L39 79L3 59z" fill="var(--earth)" />
          <path d="M39 70L75 50V59L39 79z" fill="#0002" />
          <path d={plot(0, 0, 1, 1)} fill="var(--ground)" />
          {GROUND[name]}
          {TREES[name].slice(0, -1).map(([u, v]) => (
            <Tree key={u} u={u} v={v} />
          ))}
        </>
      )}
      <g className="model-stands">{STANDS[name]}</g>
      {!bare && <Tree u={TREES[name].at(-1)[0]} v={TREES[name].at(-1)[1]} />}
    </svg>
  )
}
