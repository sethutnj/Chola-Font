import { DAY, INSIDE, KOVIL, LAMP, PEEK, blend, inKovil, line, ofKovil, storeys } from './campus.js'
import { flat } from './ground.js'
import { drawSign, signOf } from './sign.js'

// The other temples from above. Their walls, gopurams, shrines and tanks are from OpenStreetMap (ODbL), made ready by
// kalvettu-training/plans/plans.py. A temple has plan: [lat, lon, reach, shapes]; shapes are half metres in steps
const ROUND = 40075017
const LEAST = 14.8 // from this nearness they are drawn

/** Metres of the plain, straight distance between two places */
const apart = ([a, b], [c, d]) => Math.hypot(a - c, (b - d) * Math.cos((a * Math.PI) / 180)) * 111195

const made = new WeakMap()
function ready(plan) {
  if (made.has(plan)) return made.get(plan)
  const [lat, , , shapes] = plan
  const points = (steps) => {
    let [x, y] = [0, 0]
    return steps.map((step, i) => (i % 2 ? (y += step) : (x += step)) / 2)
  }
  const shut = (kind) => (shapes[kind] ?? []).map((s) => line(points(s)))
  const towers = (shapes.tower ?? []).map((s) => {
    const foot = points(s)
    const four = foot.length === 8 ? [0, 2, 4, 6].map((i) => [foot[i], foot[i + 1]]) : null
    const middle = four && [0, 1].map((k) => four.reduce((sum, c) => sum + c[k] / 4, 0))
    return { path: line(foot), sides: four && storeys(four, four.map((c) => c.map((v, k) => middle[k] + (v - middle[k]) * 0.4)), 4) }
  })
  const got = {
    box: shapes.court?.[0]?.length === 8 ? points(shapes.court[0]) : null,
    across: ROUND * Math.cos((lat * Math.PI) / 180),
    towers,
    roads: (shapes.road ?? []).map(([wide, ...s]) => [wide, line(points(s), false)]),
    walls: (shapes.wall ?? []).map((s) => line(points(s), false)),
    ...Object.fromEntries(['lake', 'court', 'base', 'roof', 'water', 'lawn'].map((kind) => [kind, shut(kind)])),
  }
  made.set(plan, got)
  return got
}

/** Draws every temple in sight whose plan is known. On the great map the squares around a temple pale, so
 * that it stands out; small: a little picture, without them and without names; spot: a box as a sign for a temple whose layout nobody has drawn yet;
 * sign: what to put in it (sign.js) */
export function drawPlans(brush, ground, view, w, h, lamp, small = false, spot = null, sign = null) {
  if (view.z < LEAST && !small) return
  // On the smallest pictures walls and streets are made bolder, or they would vanish
  const bold = small && h < 80 ? 116 / h : 1
  const ink = lamp ? LAMP : DAY
  const world = 256 * 2 ** view.z
  const seen = ground.holy.filter(({ plan, flat: [x, y], name }) => {
    if (!plan || name === KOVIL) return false
    const far = ((plan[2] + 200) / ROUND) * 1.03 * world
    return Math.abs(x - view.x) * world < w / 2 + far && Math.abs(y - view.y) * world < h / 2 + far
  })
  // Only its own streets then, not a neighbour's too
  if (spot) seen.splice(0, seen.length, { plan: spot, flat: flat(spot) })
  const at = (all, draw) => {
    for (const temple of all) {
      const p = ready(temple.plan)
      brush.save()
      brush.translate(w / 2 + (temple.flat[0] - view.x) * world, h / 2 + (temple.flat[1] - view.y) * world)
      brush.scale(world / p.across, world / p.across)
      brush.lineJoin = brush.lineCap = 'round'
      draw(p)
      brush.restore()
    }
  }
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
    fill([path], ink.shade)
    brush.restore()
  }
  let pale = small ? 1 : 0
  if (!small) {
    for (const { plan, flat: [x, y] } of seen) {
      const far = Math.hypot(x - view.x, y - view.y) * ready(plan).across - plan[2]
      pale = Math.max(pale, Math.min(1, (300 - far) / 150) * Math.min(1, view.z - LEAST))
    }
    if (pale > 0) {
      brush.fillStyle = `rgb(${ink.veil} / ${Math.round(pale * 82)}%)`
      brush.fillRect(0, 0, w, h)
    }
  }
  if (pale > 0) {
    brush.globalAlpha = pale
    at(seen, ({ roads }) => roads.forEach(([wide, path]) => stroke([path], bold > 1 ? ink.bold : ink.kerb, (wide + 1.6) * (bold > 1 ? 1.9 : 1))))
    at(seen, ({ roads }) => roads.forEach(([wide, path]) => stroke([path], ink.street, wide * (bold > 1 ? 1.4 : 1))))
    brush.globalAlpha = 1
  }
  at(seen, ({ box, lake, court, base, roof, water, lawn, walls, towers }) => {
    const lone = bold > 1 && !base.length && !roof.length && !towers.length
    fill(lake, ink.water)
    stroke(lake, ink.wall, 1)
    if (lone) court.forEach((p) => shadow(p, 7))
    fill(court, lone && !sign?.kind ? ink.lone : ink.court)
    fill(lawn, ink.lawn)
    fill(base, ink.base)
    stroke(base, ink.rim, 0.7)
    fill(water, ink.water)
    stroke(water, ink.wall, 1)
    // The wall around it, with its shade
    stroke(court, ink.rim, 3.6 * bold)
    stroke(court, ink.roof, 2.4 * (bold > 1 ? 1.4 : 1))
    if (sign && box) drawSign(brush, box, sign, ink)
    stroke(walls, ink.rim, 2.4)
    stroke(walls, ink.roof, 1.5)
    roof.forEach((p) => shadow(p, 2.4))
    towers.forEach(({ path }) => shadow(path, 5))
    for (const p of roof) {
      fill([p], ink.roof)
      stroke([p], ink.rim, 0.7)
    }
    for (const { path, sides } of towers) {
      for (const [side, light] of sides ?? [[path, 0.6]]) {
        brush.fillStyle = brush.strokeStyle = blend(ink.tower, light)
        brush.lineWidth = 0.12
        brush.fill(side)
        brush.stroke(side)
      }
    }
  })
}

/** The names of the temples in sight, once their layout shows */
export function namePlans(brush, ground, view, w, h, lamp) {
  const ink = lamp ? LAMP : DAY
  const world = 256 * 2 ** view.z
  brush.textAlign = 'center'
  brush.textBaseline = 'top'
  brush.lineJoin = 'round'
  brush.font = "700 15px system-ui, 'Noto Sans Tamil', sans-serif"
  for (const { plan, name, flat: [x, y] } of ground.holy) {
    if (!plan || name === KOVIL || view.z < insideOf(plan)) continue
    const [px, py] = [w / 2 + (x - view.x) * world, h / 2 + (y - view.y) * world + (isBare(plan) ? 6 : (plan[2] * 0.55 * world) / ready(plan).across)]
    if (px < 0 || px > w || py < 0 || py > h) continue
    brush.strokeStyle = ink.halo
    brush.lineWidth = 4
    brush.strokeText(name, px, py)
    brush.fillStyle = ink.name
    brush.fillText(name, px, py)
  }
}

/** From this nearness its inscriptions stand on their own places: the greater the temple, the sooner */
export const insideOf = (plan) => INSIDE - (plan ? Math.max(0, Math.log2(plan[2] / 130)) : 0)

/** Nothing inside it is known, so its mark stands there */
export const isBare = ([, , , shapes]) => !shapes.tower && (shapes.roof?.length ?? 0) < 2

/** Whether its buildings are known, not its wall alone */
const isRich = ([, , , { base = [], roof = [], tower = [] }]) => base.length + roof.length + tower.length > 2

/** Where a small picture of the temple looks, and how near */
export const peekOf = ({ plan }) => {
  const [lat, lon, reach] = plan
  const across = ROUND * Math.cos((lat * Math.PI) / 180)
  return {
    at: [lat, lon],
    close: Math.min(18.2, Math.log2((116 / (1.75 * Math.max(reach, 34))) * (across / 256))),
    bare: isBare(plan),
  }
}
/** Its small picture, for the list: { at, close, spot, sign }. A box shows a little more of its streets and tank */
export function thumbOf({ name, plan, spot }) {
  if (name === KOVIL) return { ...PEEK, close: PEEK.close - 0.2 }
  if (!plan && !spot) return null
  const { at, close } = peekOf({ plan: plan ?? spot })
  if (plan && isRich(plan)) return { at, close }
  // Within four plain walls stands a sign, unless something there is known
  const { court, base, roof, tower, water, lawn, wall } = (plan ?? spot)[3]
  const plain = court?.[0].length === 8 && !(base || roof || tower || water || lawn || wall)
  return plain ? { at, close: close - 0.2, spot: plan ?? spot, sign: signOf(name) } : { at, close: close - 0.35 }
}

/** The whole temple, for the map to go to */
export const wholeOf = ({ plan: [lat, lon, reach] }) => {
  const by = (Math.max(reach, 40) * 0.75) / 111195
  const side = by / Math.cos((lat * Math.PI) / 180)
  return [[lat - by, lon - side], [lat + by, lon + side]]
}

/** The temples that have inscriptions: [{ temple, stones }]. An inscription belongs to the temple it stands in */
export function byTemple(places, holy, big) {
  const all = [{ temple: big, stones: ofKovil(places) }]
  for (const place of places) {
    if (!place.at || inKovil(place.at)) continue
    let best = null
    for (const temple of holy) {
      if (temple.name === KOVIL) continue
      const far = apart(place.at, temple.at) - (temple.plan ? temple.plan[2] + 25 : 120)
      if (far < 0 && (!best || far < best.far)) best = { temple, far }
    }
    if (!best) continue
    const had = all.find(({ temple }) => temple.name === best.temple.name)
    if (had) had.stones.push(place)
    else all.push({ temple: { ...best.temple, icon: 'temple' }, stones: [place] })
  }
  return all.filter(({ stones }) => stones.length)
}
