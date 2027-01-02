import { LINES } from './campus-lines.js'
import { flat } from './ground.js'

// The Periya Kovil from above, a part of the map once one comes near
export const KOVIL = 'தஞ்சைப் பெரிய கோவில்'
const MIDDLE = flat([10.7828, 79.1318])
const ROUND = 40075017 * Math.cos((10.7828 * Math.PI) / 180) // metres in the flat world, here

const toFlat = (x, y) => [MIDDLE[0] + x / ROUND, MIDDLE[1] + y / ROUND]
const toPlace = (x, y) => {
  const [fx, fy] = toFlat(x, y)
  return [(Math.atan(Math.sinh(Math.PI * (1 - 2 * fy))) * 180) / Math.PI, (fx - 0.5) * 360]
}

/** Whether a place is in the campus: between the two gopurams and the far wall, and a little around */
export const inKovil = (at) => {
  const [x, y] = flat(at)
  const [east, south] = [(x - MIDDLE[0]) * ROUND, (y - MIDDLE[1]) * ROUND]
  return east > -165 && east < 185 && south > -110 && south < 128
}

// Inscriptions of the temple whose exact place nobody has measured yet: about where they are, to be shown only here.
// A measured place takes over by itself
const ABOUT = { 'ravi-balur': { at: toPlace(8.9, -49.5), where: 'அம்மன் சந்நிதிக்குப் பின்புறம்' } }

/** The inscriptions of this temple: { ...place, at, where, rough } */
export const ofKovil = (places) =>
  places
    .filter((p) => (p.at ? inKovil(p.at) : ABOUT[p.id]))
    .map((p) => ({ ...p, at: p.at ?? ABOUT[p.id].at, where: ABOUT[p.id]?.where, rough: !p.at }))

// The heart of it, for the map to go to
export const WHOLE = [toPlace(-94, -64), toPlace(118, 74)]
/** Its middle, and how near a small picture of it is drawn */
export const PEEK = { at: toPlace(10, -12), close: 16.55 }
// From this nearness the inscriptions stand on their own places; from farther off one mark stands for them all
export const INSIDE = 16.2
/** Whether the map is near enough to the temple to draw it */
/** Whether the temple is in the middle of this view, or at most so many metres off it */
export const atKovil = ({ x, y, z }, w, h, off = 0) => {
  const world = 256 * 2 ** z
  const more = (off / ROUND) * world
  return z >= 14.5 && Math.abs(MIDDLE[0] - x) * world < w * 0.6 + more && Math.abs(MIDDLE[1] - y) * world < h * 0.6 + more
}

const NAMES = [
  ['பெருவுடையார் சந்நிதி', -71, 57, 1],
  ['அம்மன் சந்நிதி', 19, -8],
  ['நந்தி மண்டபம்', 43, 3],
  ['இராசராசன் திருவாயில்', 97, -9],
  ['கேரளாந்தகன் திருவாயில்', 164, -31],
  ['முருகன் சந்நிதி', -104, 15],
  ['பிள்ளையார் சந்நிதி', -97, 80],
  ['கருவூரார் சந்நிதி', -110, 41],
  ['நடராசர் மண்டபம்', 57, -43],
  ['சண்டிகேசுவரர் சந்நிதி', -71, -8],
  ['திருச்சுற்று மாளிகை', 10, 74],
]

export const DAY = {
  bold: '#d2cab9', lone: '#efcf9c',
  street: '#ffffff', base: '#eed5ab', veil: '241 238 231', kerb: '#e3dfd5',
  court: '#f4e7cb', lawn: '#c6dfa9', garden: '#c0de9f', tree: '#7fae5c', water: '#8dd2fa', path: '#fffaf0', wall: '#c9a87c',
  roof: '#e3b987', rim: '#b98552', tower: ['#f0c48e', '#a9672f'], shade: 'rgb(70 40 10 / 26%)', gold: '#f2b705', name: '#3a2a1a', halo: '#fff8ea',
}
export const LAMP = {
  bold: '#12151a', lone: '#6d543a',
  street: '#4b525e', base: '#5c4936', veil: '32 36 43', kerb: '#15181d',
  court: '#33312e', lawn: '#2b4030', garden: '#44683a', tree: '#7da567', water: '#275a80', path: '#45423d', wall: '#7a654a',
  roof: '#9a7650', rim: '#d0a26d', tower: ['#d0a26d', '#5e3a1b'], shade: 'rgb(0 0 0 / 45%)', gold: '#f2b705', name: '#fbeeda', halo: '#20242b',
}

export const line = (points, shut = true) => {
  const path = new Path2D()
  for (let i = 0; i < points.length; i += 2) path[i ? 'lineTo' : 'moveTo'](points[i], points[i + 1])
  if (shut) path.closePath()
  return path
}
const PATHS = Object.fromEntries(Object.entries(LINES).map(([name, all]) => [name, all.map((p) => line(p, name !== 'path' && name !== 'fort'))]))

const corners = (p) => [0, 2, 4, 6].map((i) => [p[i], p[i + 1]])
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
/** The four sides of each storey, one within the other: [path, how much light falls on it] */
export function storeys(foot, top, many) {
  const inner = foot.map((c) => top.reduce((best, d) => (Math.hypot(d[0] - c[0], d[1] - c[1]) < Math.hypot(best[0] - c[0], best[1] - c[1]) ? d : best)))
  const middle = mix(mix(foot[0], foot[1], 0.5), mix(foot[2], foot[3], 0.5), 0.5)
  const sides = []
  for (let n = 0; n < many; n++) {
    // A step lies flat and bright, then a side falls off in shade
    for (const [from, to, step] of [[n, n + 0.4, 0.16], [n + 0.4, n + 1, -0.1]]) {
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        const [a, b] = [mix(foot[i], inner[i], from / many), mix(foot[j], inner[j], from / many)]
        const [c, d] = [mix(foot[j], inner[j], to / many), mix(foot[i], inner[i], to / many)]
        const out = mix(foot[i], foot[j], 0.5)
        const far = Math.hypot(out[0] - middle[0], out[1] - middle[1])
        const light = 0.5 + (0.36 * ((out[0] - middle[0]) * -0.6 + (out[1] - middle[1]) * -0.8)) / far + step
        sides.push([line([...a, ...b, ...c, ...d]), light])
      }
    }
  }
  // Its flat top
  sides.push([line(inner.flat()), 0.95])
  return sides
}
const VIMANAM = [[-63.5, 17.2], [-54.7, 41.7], [-79, 50.6], [-88, 25.9]]
const HEAD = [-71.2, 33.5]
const TOWERS = [
  storeys(VIMANAM, VIMANAM.map((c) => mix(c, HEAD, 0.74)), 9),
  ...LINES.gates.map((gate, i) => storeys(corners(gate), corners(LINES.gateTops[i]).map((c, _, all) => mix(c, mix(all[0], all[2], 0.5), 0.45)), 4)),
]
const TALL = [[line(VIMANAM.flat()), 13], [PATHS.gates[0], 6], [PATHS.gates[1], 7]]

export const blend = ([light, dark], t) => {
  const [a, b] = [light, dark].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))
  return `rgb(${a.map((v, i) => Math.round(b[i] + (v - b[i]) * Math.min(1, Math.max(0, t)))).join(' ')})`
}

export function drawKovil(brush, view, w, h, lamp, named = true) {
  const ink = lamp ? LAMP : DAY
  const size = (256 * 2 ** view.z) / ROUND // of a metre
  const [left, top] = [w / 2 + (MIDDLE[0] - view.x) * ROUND * size, h / 2 + (MIDDLE[1] - view.y) * ROUND * size]
  brush.save()
  brush.translate(left, top)
  brush.scale(size, size)
  brush.lineJoin = brush.lineCap = 'round'
  const fill = (paths, colour) => {
    brush.fillStyle = colour
    paths.forEach((p) => brush.fill(p))
  }
  const stroke = (paths, colour, wide) => {
    brush.strokeStyle = colour
    brush.lineWidth = wide
    paths.forEach((p) => brush.stroke(p))
  }
  const shadow = (path, far) => {
    brush.save()
    brush.translate(far * 0.6, far * 0.8)
    brush.fillStyle = ink.shade
    brush.fill(path)
    brush.restore()
  }
  fill(PATHS.moat, ink.water)
  stroke(PATHS.fort, ink.wall, 3)
  fill(PATHS.court, ink.court)
  fill(PATHS.lawn, ink.lawn)
  fill(PATHS.pond, ink.water)
  stroke(PATHS.path, ink.path, 3)
  const low = [...PATHS.cloister, ...PATHS.hall, ...PATHS.porch, ...PATHS.nandi, ...PATHS.shrines]
  low.forEach((p) => shadow(p, 2.6))
  TALL.forEach(([p, far]) => shadow(p, far))
  fill(low, ink.roof)
  stroke(low, ink.rim, 0.7)
  for (const sides of TOWERS) {
    for (const [path, light] of sides) {
      brush.fillStyle = brush.strokeStyle = blend(ink.tower, light)
      brush.lineWidth = 0.12
      brush.fill(path)
      brush.stroke(path)
    }
  }
  // The round head stone and its golden pot
  const ball = brush.createRadialGradient(HEAD[0] - 1.4, HEAD[1] - 1.8, 0.4, ...HEAD, 4.6)
  ball.addColorStop(0, ink.tower[0])
  ball.addColorStop(1, ink.tower[1])
  for (const [wide, colour] of [[4.6, ball], [1.1, ink.gold]]) {
    brush.beginPath()
    brush.arc(...HEAD, wide, 0, 2 * Math.PI)
    brush.fillStyle = colour
    brush.fill()
  }
  brush.restore()

  if (!named || view.z < INSIDE) return
  // The names that have room, the greater first
  const taken = []
  brush.textAlign = 'center'
  brush.textBaseline = 'top'
  brush.lineJoin = 'round'
  for (const [name, x, y, great] of NAMES) {
    const high = great ? 15 : 13
    brush.font = `${great ? 700 : 600} ${high}px system-ui, 'Noto Sans Tamil', sans-serif`
    const wide = brush.measureText(name).width
    const [own, py] = [left + x * size, top + y * size]
    // At the edge a name moves in a little rather than being cut; much further it would seem to belong to something else
    const px = Math.min(w - wide / 2 - 6, Math.max(wide / 2 + 6, own))
    if (Math.abs(px - own) > 20) continue
    const box = [px - wide / 2 - 4, py - 3, px + wide / 2 + 4, py + high + 8]
    if (taken.some((b) => b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1])) continue
    taken.push(box)
    brush.strokeStyle = ink.halo
    brush.lineWidth = 4
    brush.strokeText(name, px, py)
    brush.fillStyle = ink.name
    brush.fillText(name, px, py)
  }
}
