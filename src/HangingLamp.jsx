import { useId } from 'react'

// The chain goes on far above the screen, so it can hang as low as each screen needs
const LINKS = 60
const LINK = 13
const TOP = LINKS * LINK

// One side of the lamp, turned as on a lathe: the oil pot, then the pan below it
const POT =
  'M24 116c10 6 22 14 22 22 0 8-16 12-19 22-1 12 5 22 11 30 12 8 34 20 40 36v8c12 12 26 30 30 46v6c16 0 28 4 30 14l2 22c10 18 26 32 36 44 10 12 8 32-4 42-14 12-26 20-32 36-8 16-26 22-30 32-4 8-18 16-22 24-6 14-12 24-20 34'
const PAN =
  'M74 524c26 10 82 42 94 74 2 14-8 26-18 32-20 12-46 20-62 26l-4 34c-8 14-22 22-28 32-14 10-24 12-28 20-8 10-16 20-28 22'

// The rings around it: half as wide, how far down, how round
const RINGS = [
  [46, 138, 16],
  [38, 190, 12],
  [78, 230, 26],
  [108, 283, 34],
  [138, 300, 40],
  [140, 322, 40],
  [177, 368, 50],
  [174, 406, 48],
  [140, 444, 36],
  [110, 476, 28],
  [68, 534, 18],
  [168, 600, 60],
  [150, 630, 48],
  [88, 656, 28],
  [84, 690, 24],
  [56, 722, 16],
  [28, 742, 8],
]

/** தூண்டா மணி விளக்கு: the hanging lamp with an oil pot over its pan and one wick, as a line drawing. */
export default function HangingLamp() {
  const glow = 'glow' + useId().replace(/\W/g, '')
  return (
    <svg className="hanging" viewBox={`0 ${-TOP} 120 ${TOP + 166}`} aria-hidden="true">
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ffb648" stopOpacity="0.6" />
          <stop offset="0.45" stopColor="#ffa632" stopOpacity="0.2" />
          <stop offset="1" stopColor="#ff9d2e" stopOpacity="0" />
        </radialGradient>
      </defs>
      {Array.from({ length: LINKS }, (_, i) =>
        // Links are seen from the front and from the side in turn
        i % 2 ? (
          <ellipse key={i} cx="60" cy={-(i + 0.5) * LINK} rx="3.6" ry="8" />
        ) : (
          <path key={i} d={`M60 ${-(i + 1) * LINK - 1}v${LINK + 2}`} strokeWidth="2.4" />
        ),
      )}
      <circle className="glow" cx="103" cy="124" r="70" fill={`url(#${glow})`} />
      <g transform="translate(60 5) scale(0.21)" strokeWidth="6">
        <circle cx="0" cy="13" r="34" />
        <path d="M-22 114C-30 60-20 26 0 26s30 34 22 88M-9 116c-6-40-2-68 9-68s15 28 9 68" />
        <path d={POT} />
        <path d={POT} transform="scale(-1 1)" />
        <path d={PAN} />
        <path d={PAN} transform="scale(-1 1)" />
        <path
          d={RINGS.map(([wide, down, round]) => `M${-wide} ${down}q${wide} ${round} ${wide * 2} 0`).join('')}
          strokeWidth="4.6"
        />
        {/* The beak that holds the wick */}
        <path d="M160 604c18-10 34-4 56 18-10 14-32 20-58 14M166 620c18-6 34-4 50 2" />
      </g>
      <g transform="translate(103 134) scale(1.25)">
        <path className="burning" d="M0 0c-6-4-5.500-11 0-20 5.500 9 6 16 0 20z" />
      </g>
    </svg>
  )
}

/** A lamp at the right side of a page, hanging from a small hook below the menu. */
export function SideLamp() {
  return (
    <div className="side-lamp">
      <HangingLamp />
    </div>
  )
}
