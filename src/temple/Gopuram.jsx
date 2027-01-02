// The gate tower of the great button, from the front: five storeys, each in a colour of its own

const COLOURS = ['#3fa6a0', '#e27d60', '#e8b04a', '#5b8fd0', '#c6679a']
const LINE = '#7a4320'
const X = 39
const FOOT = 60
const HIGH = 5.2

export default function Gopuram() {
  let half = 12 // as wide as the storey is, by half
  let foot = FOOT - 8
  const storeys = COLOURS.map((colour) => {
    const [a, y, b] = [half, foot, half * 0.86]
    half = b * 0.97
    foot -= HIGH
    return (
      <g key={colour}>
        <path d={`M${X - a} ${y}L${X - b} ${y - HIGH + 0.9}H${X + b}L${X + a} ${y}z`} fill={colour} />
        <path d={`M${X + a * 0.3} ${y}V${y - HIGH + 0.9}H${X + b}L${X + a} ${y}z`} fill="#0002" />
        <path d={[-0.62, -0.34, 0.34, 0.62].map((m) => `M${X + a * m} ${y - 0.8}v${-HIGH * 0.45}`).join('')} stroke="#fff" strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />
        <path d={`M${X - 1} ${y - 0.4}v${-HIGH * 0.5}h2v${HIGH * 0.5}z`} fill={LINE} />
        <path d={`M${X - b - 0.9} ${y - HIGH + 0.5}H${X + b + 0.9}`} stroke={LINE} strokeLinecap="round" />
      </g>
    )
  })
  return (
    <>
      <ellipse cx={X + 2} cy={FOOT} rx="15.600" ry="4.100" fill="#0003" />
      <path d={`M${X - 13} ${FOOT}v-8h26v8z`} fill="#d9a066" />
      <path d={`M${X + 3.6} ${FOOT}v-8h9.400v8z`} fill="#0002" />
      <path d={`M${X - 3} ${FOOT}v-4.500q3-3.200 6 0v4.500z`} fill="#5c2f10" />
      <path d={`M${X - 13.6} ${FOOT - 8}h27.200`} stroke={LINE} strokeWidth="1.1" strokeLinecap="round" />
      {storeys}
      {/* The rounded roof, and the pots of gold on it */}
      <path d={`M${X - half} ${foot + 0.2}Q${X - half} ${foot - 5} ${X} ${foot - 5}Q${X + half} ${foot - 5} ${X + half} ${foot + 0.2}z`} fill={COLOURS[0]} stroke={LINE} strokeWidth="0.8" />
      <path d={[-0.6, -0.2, 0.2, 0.6].map((m) => `M${X + half * m} ${foot - 4.3}v-3.200`).join('')} stroke="#e2a520" strokeWidth="1.2" strokeLinecap="round" />
    </>
  )
}
