import { blend, line, storeys } from './campus.js'

// What stands within the box of a temple whose buildings nobody has drawn: a sign for the list, not its own layout. By
// chance nothing, a gopuram with a shrine, or one great vimanam, and some of them have a garden. Always the same for a name

const EMPTY = 0
const SHRINE = 1

/** By chance, from the name: { kind: 0 to 2, green: 0 to 2 } */
export function signOf(name) {
  let n = 2166136261
  for (const c of name) n = Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0
  n = Math.imul(n ^ (n >>> 15), 2246822507) >>> 0
  n = (n ^ (n >>> 13)) >>> 0
  return { kind: n % 3, green: Math.floor(n / 3) % 3, turned: Math.floor(n / 9) % 2 }
}

/** box: its four corners in metres, [x, y, x, y, ...] */
export function drawSign(brush, box, { kind, green, turned }, ink) {
  const c = [0, 2, 4, 6].map((i) => [box[i], box[i + 1]])
  const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
  // Along its longer side; the gate at one end or the other
  if (long(c[0], c[1]) < long(c[1], c[2])) c.push(c.shift())
  if (turned) c.push(c.shift(), c.shift())
  const [wide, high] = [long(c[0], c[1]), long(c[0], c[3])]
  const at = (x, y) => [0, 1].map((k) => c[0][k] + (c[1][k] - c[0][k]) * (x / wide) + (c[3][k] - c[0][k]) * (y / high))
  const four = (x, y, w, h) => [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)]
  const fill = (corners, colour) => {
    brush.fillStyle = colour
    brush.fill(line(corners.flat()))
  }
  const dot = (x, y, r, colour) => {
    brush.beginPath()
    brush.arc(...at(x, y), r, 0, 2 * Math.PI)
    brush.fillStyle = colour
    brush.fill()
  }
  const garden = (x, y, w, h) => {
    fill(four(x, y, w, h), ink.garden)
    const many = Math.max(1, Math.round(Math.max(w, h) / (high * 0.3)))
    for (let i = 0; i < many; i++) {
      const [along, aside] = [(i + 0.5) / many, 0.5 + (i % 2 ? 0.14 : -0.14)]
      dot(...(w > h ? [x + w * along, y + h * aside] : [x + w * aside, y + h * along]), high * 0.05, ink.tree)
    }
  }
  const tower = (x, y, w, h, many) => {
    const foot = four(x - w / 2, y - h / 2, w, h)
    brush.save()
    brush.translate(high * 0.03, high * 0.045)
    fill(foot, ink.shade)
    brush.restore()
    for (const [side, light] of storeys(foot, four(x - w * 0.16, y - h * 0.16, w * 0.32, h * 0.32), many)) {
      brush.fillStyle = brush.strokeStyle = blend(ink.tower, light)
      brush.lineWidth = high * 0.004
      brush.fill(side)
      brush.stroke(side)
    }
  }
  const edge = high * 0.09
  if (kind === EMPTY) {
    if (green === 1) garden(edge, edge, wide * 0.27, high - 2 * edge)
    if (green === 2) garden(edge, high * 0.63, wide - 2 * edge, high * 0.37 - edge)
  } else if (kind === SHRINE) {
    if (green) garden(edge, high * 0.76, wide * 0.68, high * 0.24 - edge)
    if (green === 2) garden(edge, edge, wide * 0.68, high * 0.24 - edge)
    const hall = four(wide * 0.3, high * 0.36, wide * 0.36, high * 0.28)
    fill(hall, ink.roof)
    brush.strokeStyle = ink.rim
    brush.lineWidth = high * 0.025
    brush.stroke(line(hall.flat()))
    tower(wide * 0.27, high / 2, high * 0.42, high * 0.42, 3)
    tower(wide, high / 2, high * 0.3, high * 0.46, 3)
  } else {
    const side = high * 0.74
    const free = (wide - side) / 2 - edge - high * 0.05
    if (green && free > 0) garden(edge, edge, free, high - 2 * edge)
    if (green === 2 && free > 0) garden(wide - edge - free, edge, free, high - 2 * edge)
    tower(wide / 2, high / 2, side, side, 5)
    dot(wide / 2, high / 2, high * 0.07, ink.gold)
  }
}
