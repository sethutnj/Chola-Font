import { POINT, hasLetters, paintPoint } from './badges.js'
import { temples } from './ground.js'
import { firstLetter } from './letters.js'

// The temples on the map: rounds of glass with the first letter of the name

const SMALL = 0.74 // beside the points of the inscriptions and towns
/** How far above its place the middle of a temple's round stands */
export const PIN = 23

// Each is drawn once and kept, so that dragging stays light
const kept = new Map()
function point({ name, tint }, many, lamp, lit) {
  const letter = firstLetter(name)
  const key = `${letter}|${many}|${lamp && tint}|${lit}`
  if (kept.has(key)) return kept.get(key)
  const got = document.createElement('canvas')
  paintPoint(got, { tint, letter, many, lit, lamp, small: true }, 2)
  // Not before the letters have come
  if (hasLetters()) kept.set(key, got)
  return got
}

/** The temples on their places, with how many inscriptions they have: { name: number }. The chosen one comes last */
export function drawTemples(brush, ground, view, w, h, lamp, chosen, counts, without) {
  const world = 256 * 2 ** view.z
  const all = temples(ground, view.z).filter(({ name }) => name !== chosen)
  const one = ground.holy.find(({ name }) => name === chosen)
  // Those with inscriptions above the others
  all.sort((a, b) => (counts[a.name] ?? 0) - (counts[b.name] ?? 0))
  for (const temple of one ? [...all, one] : all) {
    if (without?.(temple)) continue
    const x = (temple.flat[0] - view.x) * world + w / 2
    const y = (temple.flat[1] - view.y) * world + h / 2
    if (x < -30 || x > w + 30 || y < -10 || y > h + 60) continue
    const by = temple === one ? SMALL * 1.2 : SMALL
    brush.drawImage(point(temple, counts[temple.name] ?? 0, lamp, temple === one), x - (POINT.wide / 2) * by, y - POINT.foot * by, POINT.wide * by, POINT.high * by)
  }
}
