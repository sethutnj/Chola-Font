// மங்கலச் சின்னங்கள்: the royal parasol and the two fly-whisks, placed as on the
// Chola royal seals: the parasol above the name, a whisk on each side of it.

// Strings of pearls along the rim of the parasol, longest at the ends
const PEARLS = Array.from({ length: 9 }, (_, i) => {
  const x = 16 + i * 16
  return [x, 89.500 - 7 * (1 - ((x - 80) / 70) ** 2), i % 2 ? 5 : 9]
})

/** வெண்கொற்றக்குடை */
function Parasol() {
  return (
    <svg className="emblem parasol" viewBox="0 0 160 134" aria-hidden="true">
      <path d="M80 2c5 5 6 9 0 14-6-5-5-9 0-14zM73 16h14c3 2 3 5 0 7H73c-3-2-3-5 0-7zM69 23h22c4 3 4 7 0 10H69c-4-3-4-7 0-10z" />
      <path d="M68 33C46 36 26 50 14 70M92 33c22 3 42 17 54 37" />
      <path d="M14 70C4 72 2 84 10 90c26-10 114-10 140 0 8-6 6-18-4-20-30-9-102-9-132 0z" />
      <path d="M12 80c30-10 106-10 136 0" />
      <path d="M72 33C58 42 48 52 42 65M77 33c-5 9-8 19-9 30M83 33c5 9 8 19 9 30M88 33c14 9 24 19 30 32" />
      {PEARLS.filter(([x]) => x !== 80).map(([x, y, drop]) => (
        <g key={x}>
          <path d={`M${x} ${y}v${drop}`} />
          <circle className="full" cx={x} cy={y + drop + 1.5} r="1.9" />
        </g>
      ))}
      <path d="M77 83v5M83 83v5M80 88c-12 6-20 18-15 30 6-1 9-5 10-10 1 5 2 8 5 11 3-3 4-6 5-11 1 5 4 9 10 10 5-12-3-24-15-30zM80 95v14" />
      <path d="M77 118v11M83 118v11M76 129h8" />
    </svg>
  )
}

/** வெண்சாமரம் */
function Whisk({ side }) {
  return (
    <svg className={`emblem whisk ${side}`} viewBox="0 0 120 150" aria-hidden="true">
      <g className="wave">
        <path d="M80 93c2 0 4-1 6-2 16-8 22-32 10-50C84 23 60 21 44 32 30 41 14 45 4 60c9-2 16-2 22-1-8 5-14 12-17 21 8-4 15-6 22-6-4 7-7 14-6 23 8-8 15-12 24-13-2 7-1 13 2 18 6-8 16-11 29-9z" />
        <path d="M91 87C86 60 54 46 26 59M88 89C74 72 52 66 31 74M84 91c-10-9-22-11-35-7M95 82c2-24-16-42-42-40M99 74c0-20-12-34-32-37" />
        <path d="M78 94l14-6 4 8-14 6zM84 101l-6 32M94 97l-7 36" />
        <path d="M75 133h15v6H75z" />
        <circle cx="82" cy="143" r="4" />
      </g>
    </svg>
  )
}

export default function Emblems() {
  return (
    <>
      <Parasol />
      <Whisk side="left" />
      <Whisk side="right" />
    </>
  )
}

/** குத்துவிளக்கு */
function StandingLamp({ x }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 126c7 9 9 18 0 28-9-10-7-19 0-28zM-9 154H9l-4 9H-5zM-4 163v26M4 163v26" />
      <path d="M-44 187c6 22 26 30 44 30s38-8 44-30c-28 8-60 8-88 0zM-44 183c-8-7-6-15 0-26 6 11 8 19 0 26zM44 183c-8-7-6-15 0-26 6 11 8 19 0 26z" />
      <path d="M-7 217v13M7 217v13M-13 230h26v10h-26zM-6 240v50M6 240v50M-13 290h26v12h-26zM-6 302c0 28-4 40-9 56M6 302c0 28 4 40 9 56M-18 358h36v10h-36z" />
      <path d="M-16 368c-4 26-18 38-36 48v18H52v-18c-18-10-32-22-36-48M-52 416H52" />
    </g>
  )
}

/**
 * Signs from the seal: conch, drum on its stand, royal seat and swastika, with a chakra
 * and a standing lamp at each end. Only a faint print under the way in.
 */
export function SealRow() {
  return (
    <svg className="seal-row" viewBox="-110 120 1380 324" aria-hidden="true">
      <StandingLamp x={-50} />
      <StandingLamp x={1210} />
      {/* Conch */}
      <g transform="translate(-75 88)">
        <path d="M100 236c-2-46 34-86 74-84 32 2 48 28 42 54-6 28-34 40-60 36-20-4-38-12-56-6zM174 152c-22 8-32 32-20 48 12 14 34 8 34-8 0-12-14-16-20-6M112 200c10 6 18 18 20 36" />
      </g>
      {/* Drum and its stand */}
      <g transform="translate(-34 0)">
        <path d="M250 206c6-26 44-34 82-34 48 0 78 14 78 42 0 28-32 40-80 40-46 0-84-12-80-48zM272 182c-14 18-14 46 2 62M390 184c14 18 14 42-2 60M274 186l24 64 24-78 22 82 24-80 20 68" />
        <path d="M236 236c6 24 24 32 52 32h98c26 0 42-14 52-32M242 254c-2 40-14 68-34 86h24c18-18 30-40 32-74M394 268c2 34 0 62 10 94h26c8-20 0-30-4-44 2-28 2-44-4-60" />
      </g>
      {/* Seat */}
      <path d="M462 216h234c18 0 18 34 0 34H462c-18 0-18-34 0-34zM470 250v184h34V250M656 250l14 184h34l-14-184M518 320h122v112H518zM518 346h122M518 406h122" />
      <circle cx="500" cy="184" r="30" />
      <circle cx="500" cy="184" r="14" />
      <circle cx="660" cy="184" r="30" />
      <circle cx="660" cy="184" r="14" />
      {/* Swastika */}
      <g transform="translate(835 285) translate(-1045 -190)">
        <path d="M1045 130v120M985 190h120M1045 130h60M1105 190v60M1045 250h-60M985 190v-60" />
        <circle cx="1076" cy="160" r="4" />
        <circle cx="1076" cy="220" r="4" />
        <circle cx="1014" cy="220" r="4" />
        <circle cx="1014" cy="160" r="4" />
      </g>
      {/* Chakra, with a flame on each side */}
      <g transform="translate(1040 285)">
        <circle r="58" />
        <circle r="46" />
        <circle r="13" />
        <circle r="4" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => (
          <path key={turn} transform={`rotate(${turn})`} d="M-4-12v-34M4-12v-34" />
        ))}
        {[0, 90, 180, 270].map((turn) => (
          <path key={turn} transform={`rotate(${turn})`} d="M-9-57c-2-9 4-13 9-23 5 10 11 14 9 23" />
        ))}
      </g>
    </svg>
  )
}
