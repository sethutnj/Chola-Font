// The tower of the great temple of Thanjavur in 48 by 48 points: [colour, path] from the back to the front.
// Drawn in the buttons and the lists (Art.jsx) and on the map itself (ground.js)
const half = (y) => 5.6 + (y - 16) * 0.45
const tiers = [0, 1, 2, 3, 4, 5, 6].map((i) => 16 + i * 3)
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`
const all = (list) => list.join('')

export const VIMANA = [
  ['#e9b26a', all(tiers.map((y) => `M${24 - half(y)} ${y}H${24 + half(y)}L${24 + half(y + 3)} ${y + 3}H${24 - half(y + 3)}z`))],
  ['#a85f24', all(tiers.map((y) => box(24 - half(y + 3) - 0.7, y + 2.1, 2 * half(y + 3) + 1.4, 0.9)))],
  ['#8a4717', all(tiers.map((y) => `M22.6 ${y + 2.1}v-1a1.4 1.2 0 0 1 2.8 0v1z`))],
  ['#e9b26a', box(8.6, 37, 30.8, 6)],
  ['#c98a43', all([11, 15.4, 31.2, 35.6].map((x) => box(x, 37, 1.6, 6)))],
  ['#6b3410', 'M20.8 43v-3a3.2 3 0 0 1 6.4 0v3z'],
  ['#a85f24', box(6, 43, 36, 2.6) + box(8, 36.4, 32, 1)],
  ['#d08a3c', 'M17.6 16C15.5 11.5 19 8 24 7.2C29 8 32.5 11.5 30.4 16z'],
  ['#a85f24', box(17, 15.2, 14, 1.2)],
  ['#f2b705', 'M23.2 7.6L22.5 5.2a1.7 1.7 0 0 1 .9-2L24 1l.6 2.2a1.7 1.7 0 0 1 .9 2L24.8 7.6z'],
]
