import { TINTS } from './badges.js'
import file from '../assets/ground.bin?url'

// The map's own ground: sea, land, rivers, main roads and the names of towns. The lines are from OpenStreetMap (ODbL),
// made ready by kalvettu-training/ground.py, and come with the site.
const UNIT = 20000
const [GREAT, ROAD, RIVER, COAST, ISLAND, WOOD, LAKE] = [0, 1, 2, 3, 4, 5, 6]

/** The part of the world the lines are known for */
export const within = ([lat, lon]) => lat > 7.9 && lat < 13.7 && lon > 76 && lon < 80.6

// The whole world as one square from 0 to 1
export const flat = ([lat, lon]) => {
  const s = Math.sin((lat * Math.PI) / 180)
  return [lon / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]
}

export const unflat = ([x, y]) => [(Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI, (x - 0.5) * 360]

// Beyond the known part each shore goes on roughly, so that the land closes far out of sight
const BEYOND = [
  [[15.5, 80.1], [15.9, 81.1], [16.7, 82.3], [17.7, 83.3], [19.8, 85.8], [24, 88], [24, 68], [19, 72.8], [14.8, 74.1], [12.5, 74.97], [11.25, 75.77]],
  [[7, 79.8], [6, 80.2], [6.2, 81.2], [7, 81.9], [8.5, 81.2]],
]

// Seen from afar, points closer together than this (in the flat world) are left out
const COARSE = [0, 1.2 / (256 * 2 ** 12), 1.2 / (256 * 2 ** 9.5)]
function levels(points) {
  return COARSE.map((least) => {
    if (!least) return Float64Array.from(points)
    const kept = [points[0], points[1]]
    for (let i = 2; i < points.length; i += 2) {
      const far = Math.abs(points[i] - kept.at(-2)) + Math.abs(points[i + 1] - kept.at(-1))
      if (far >= least || i === points.length - 2) kept.push(points[i], points[i + 1])
    }
    return Float64Array.from(kept)
  })
}

function unpack(bytes) {
  const lines = []
  let at = 0
  const next = () => {
    let n = 0
    let by = 1
    let b
    do {
      b = bytes[at++]
      n += (b & 127) * by
      by *= 128
    } while (b > 127)
    return n % 2 ? -(n + 1) / 2 : n / 2
  }
  let shores = 0
  while (at < bytes.length) {
    const kind = bytes[at++]
    const many = next()
    const points = []
    let [lat, lon] = [0, 0]
    for (let i = 0; i < many; i++) {
      lat += next()
      lon += next()
      points.push(...flat([lat / UNIT, lon / UNIT]))
    }
    if (kind === COAST) BEYOND[shores++]?.forEach((p) => points.push(...flat(p)))
    const xs = points.filter((_, i) => i % 2 === 0)
    const ys = points.filter((_, i) => i % 2)
    lines.push({ kind, levels: levels(points), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] })
  }
  return lines
}

// Each temple gets one of the colours as if by chance, but not one that its near neighbours have
function tinted(holy) {
  holy.forEach((temple, i) => {
    const near = Array(TINTS).fill(Infinity)
    for (const { flat: [x, y], tint } of holy.slice(0, i)) near[tint] = Math.min(near[tint], Math.hypot(x - temple.flat[0], y - temple.flat[1]))
    const free = near.map((far, tint) => ({ far, tint })).sort((a, b) => b.far - a.far || a.tint - b.tint).slice(0, TINTS - 3)
    const chance = [...temple.name].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 9973, 7)
    temple.tint = free[chance % free.length].tint
  })
  return holy
}

let loading
export const loadGround = () => {
  loading ??= Promise.all([
    fetch(file).then((r) => {
      if (!r.ok) throw new Error(r.status)
      return r.arrayBuffer()
    }),
    import('./towns.json'),
    import('./plans.json'),
  ]).then(([lines, { default: towns }, { default: plans }]) => ({
    lines: unpack(new Uint8Array(lines)),
    towns: towns
      .filter(([, , , , , town]) => town)
      .map(([name, , lat, lon, known]) => ({ name: name.split(/[(,]/)[0].trim(), at: flat([lat, lon]), known })),
    names: new Map(),
    holy: tinted(
      towns
      // The list has a few temple tanks too
      .filter(([name, , , , , town]) => !town && !name.endsWith('குளம்'))
      .map(([name, , lat, lon, known]) => {
        // Its layout from above, where one is known, tells its place better too
        const drawn = plans[name]
        // Marked with a 1: only its streets are known, with a box as a sign, for the card alone
        const [plan, spot] = drawn?.[4] ? [undefined, drawn] : [drawn, undefined]
        const at = plan ? plan.slice(0, 2) : [lat, lon]
        return { name, at, flat: flat(at), known, plan, spot }
      }),
    ),
    spots: new Map(),
  }))
  loading.catch(() => (loading = undefined))
  return loading
}

const DAY = { sea: ['#7fd3fb', '#45adf5'], land: '#f1eee7', sand: '#fbdf9f', wood: '#cbe4b8', river: '#8dd2fa', road: '#ffffff', edge: '#e3dfd5', name: '#5a616b', strong: '#23272e', halo: '#f7f5f0' }
const LAMP = { sea: ['#174a72', '#103350'], land: '#20242b', sand: '#5a5138', wood: '#263c2d', river: '#275a80', road: '#4b525e', edge: '#15181d', name: '#b4bcc8', strong: '#eef1f5', halo: '#20242b' }

const FONT = "system-ui, 'Noto Sans Tamil', sans-serif"
const size = (known) => (known >= 36 ? 15 : known >= 18 ? 13 : 12)

// Which names have room at this nearness: the better known first. Worked out once for the whole
// land, so that no name comes or goes while the map is dragged
function names(ground, brush, z) {
  const step = Math.floor(z * 2) / 2
  const had = ground.names.get(step)
  if (had) return had
  const world = 256 * 2 ** step
  const least = step < 8 ? 24 : step < 9.5 ? 16 : step < 11 ? 9 : 0
  const taken = new Map()
  const got = []
  for (const town of ground.towns) {
    if (town.known < least) continue
    const tall = size(town.known)
    brush.font = `600 ${tall}px ${FONT}`
    const wide = brush.measureText(town.name).width
    const [x, y] = [town.at[0] * world, town.at[1] * world]
    const box = [x - wide / 2 - 34, y - 34, x + wide / 2 + 34, y + tall + 40]
    const cells = []
    for (let i = Math.floor(box[0] / 120); i <= Math.floor(box[2] / 120); i++) {
      for (let j = Math.floor(box[1] / 120); j <= Math.floor(box[3] / 120); j++) cells.push(`${i},${j}`)
    }
    const meets = (o) => o[0] < box[2] && o[2] > box[0] && o[1] < box[3] && o[3] > box[1]
    if (cells.some((c) => taken.get(c)?.some(meets))) continue
    cells.forEach((c) => (taken.get(c) ?? taken.set(c, []).get(c)).push(box))
    got.push({ ...town, tall, wide })
  }
  ground.names.set(step, got)
  return got
}

// The temples that have room at this nearness, the better known first
export function temples(ground, z) {
  const step = Math.floor(z * 2) / 2
  const had = ground.spots.get(step)
  if (had) return had
  const world = 256 * 2 ** step
  const taken = new Set()
  const got = ground.holy.filter(({ flat: [x, y] }) => {
    const [i, j] = [Math.round((x * world) / 40), Math.round((y * world) / 40)]
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (taken.has(`${i + a},${j + b}`)) return false
    taken.add(`${i},${j}`)
    return true
  })
  ground.spots.set(step, got)
  return got
}

/** Draws the ground for a view { x, y, z } on a canvas of w by h points. told: a place named already, by a mark */
export function drawGround(brush, ground, view, w, h, lamp, named = true, told = null) {
  const colour = lamp ? LAMP : DAY
  const world = 256 * 2 ** view.z
  const [left, top] = [view.x * world - w / 2, view.y * world - h / 2]
  const seen = [(left - 20) / world, (top - 20) / world, (left + w + 20) / world, (top + h + 20) / world]
  const level = view.z < 9.5 ? 2 : view.z < 12 ? 1 : 0
  const deep = brush.createLinearGradient(0, 0, w, h)
  colour.sea.forEach((c, i) => deep.addColorStop(i, c))
  brush.fillStyle = deep
  brush.fillRect(0, 0, w, h)
  const draw = (chosen) => {
    brush.beginPath()
    for (const line of ground.lines) {
      const [x1, y1, x2, y2] = line.box
      if (!chosen(line.kind) || x1 > seen[2] || x2 < seen[0] || y1 > seen[3] || y2 < seen[1]) continue
      const p = line.levels[level]
      brush.moveTo(p[0] * world - left, p[1] * world - top)
      for (let i = 2; i < p.length; i += 2) brush.lineTo(p[i] * world - left, p[i + 1] * world - top)
    }
  }
  brush.lineJoin = 'round'
  brush.lineCap = 'round'
  const stroke = (chosen, style, wide) => {
    draw(chosen)
    brush.strokeStyle = style
    brush.lineWidth = wide
    brush.stroke()
  }
  const near = Math.max(0, Math.min(1, (view.z - 8) / 6))
  // The shore is a strip of sand, half of it under the land
  draw((kind) => kind === COAST || kind === ISLAND)
  brush.strokeStyle = colour.sand
  brush.lineWidth = 9 + 14 * near
  brush.stroke()
  brush.fillStyle = colour.land
  brush.fill()
  const fill = (chosen, style) => {
    draw((kind) => kind === chosen)
    brush.fillStyle = style
    brush.fill()
  }
  fill(WOOD, colour.wood)
  fill(LAKE, colour.river)
  stroke((kind) => kind === RIVER, colour.river, 1 + 3.5 * near)
  const small = view.z > 9
  if (small) stroke((kind) => kind === ROAD, colour.edge, 2.4 + 5.4 * near)
  stroke((kind) => kind === GREAT, colour.edge, 4.2 + 9 * near)
  if (small) stroke((kind) => kind === ROAD, colour.road, 1.4 + 4.6 * near)
  stroke((kind) => kind === GREAT, colour.road, 3 + 8 * near)
  if (!named) return
  brush.textAlign = 'center'
  brush.textBaseline = 'top'
  for (const town of names(ground, brush, view.z)) {
    const [x, y] = [town.at[0] * world - left, town.at[1] * world - top]
    if (told && Math.abs(town.at[0] - told.x) + Math.abs(town.at[1] - told.y) < 1e-7) continue
    if (x < -town.wide || x > w + town.wide || y < -40 || y > h + 10) continue
    brush.beginPath()
    brush.arc(x, y, town.known >= 36 ? 3 : 2, 0, 2 * Math.PI)
    brush.fillStyle = town.known >= 36 ? colour.strong : colour.name
    brush.fill()
    brush.font = `${town.known >= 36 ? 600 : 400} ${town.tall}px ${FONT}`
    brush.strokeStyle = colour.halo
    brush.lineWidth = 4
    brush.strokeText(town.name, x, y + 5)
    brush.fillText(town.name, x, y + 5)
  }
}
