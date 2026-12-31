import { atKovil, drawKovil } from './campus.js'
import { drawGround, flat, temples } from './ground.js'
import { firstLetter } from './letters.js'
import { drawPlans, isDrawn, thumbOf } from './plans.js'

// The temples on the map: where the buildings are known the picture of the list, else the first letter
// of the name as the Cholas wrote it, since so many plain boxes would look alike. On a pin with a white rim

// Behind the letter, and the letter itself
const DAY = [['#f6dcb4', '#6b3a14'], ['#c9e4fa', '#174d79'], ['#d3e8c3', '#2f5a24'], ['#f6d0c5', '#7c2f23']]
const LAMP = [['#4a3b2b', '#f5cf97'], ['#264057', '#a9d6f8'], ['#2e4630', '#bfe0ac'], ['#543630', '#f5bcad']]

const [WIDE, HIGH, SIDE, RIM, DOTS] = [46, 54, 32, 2.5, 2]
const LIST = 56 // the picture's side in the list
/** How far above its place the middle of a pin stands */
export const PIN = 23

function sheet(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w * DOTS
  canvas.height = h * DOTS
  const brush = canvas.getContext('2d')
  brush.scale(DOTS, DOTS)
  return [canvas, brush]
}

// The temple from above, as small as the pin
function above(ground, { at, close, spot }, side, lamp) {
  const [canvas, brush] = sheet(side, side)
  // Drawn as large as in the list, where the Periya Kovil still shows, then made smaller
  brush.scale(side / LIST, side / LIST)
  side = LIST
  const [x, y] = flat(at)
  const view = { x, y, z: close + Math.log2(side / 116) }
  drawGround(brush, ground, view, side, side, lamp, false)
  if (atKovil(view, side, side)) drawKovil(brush, view, side, side, lamp, false)
  drawPlans(brush, ground, view, side, side, lamp, true, spot)
  return canvas
}

function make(ground, temple, lamp, lit) {
  const [canvas, brush] = sheet(WIDE, HIGH)
  const left = (WIDE - SIDE) / 2
  const top = HIGH - 6 - PIN - SIDE / 2 // six are left below the tip for the shadow
  const foot = top + SIDE
  brush.beginPath()
  brush.roundRect(left, top, SIDE, SIDE, 10)
  brush.moveTo(WIDE / 2 - 7, foot - 1)
  brush.lineTo(WIDE / 2, HIGH - 6)
  brush.lineTo(WIDE / 2 + 7, foot - 1)
  brush.closePath()
  brush.shadowColor = 'rgb(20 40 70 / 40%)'
  brush.shadowBlur = 6 * DOTS
  brush.shadowOffsetY = 2 * DOTS
  brush.fillStyle = lit ? '#1a86ee' : '#ffffff'
  brush.fill()
  brush.shadowColor = 'transparent'
  const side = SIDE - 2 * RIM
  brush.beginPath()
  brush.roundRect(left + RIM, top + RIM, side, side, 8)
  brush.clip()
  if (isDrawn(temple)) {
    brush.drawImage(above(ground, thumbOf(temple), side, lamp), left + RIM, top + RIM, side, side)
    return canvas
  }
  const [face, ink] = (lamp ? LAMP : DAY)[temple.tint]
  brush.fillStyle = face
  brush.fillRect(left, top, SIDE, SIDE)
  // In the very middle and as large as fits, whatever the letter's shape
  const letter = firstLetter(temple.name)
  const measure = (tall) => {
    brush.font = `${tall}px 'Ravi Balur', cursive`
    const m = brush.measureText(letter)
    return [m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]
  }
  let [l, r, a, d] = measure(20)
  const most = Math.max(l + r, a + d)
  if (most > side - 6) [l, r, a, d] = measure((20 * (side - 6)) / most)
  brush.fillStyle = brush.strokeStyle = ink
  brush.lineWidth = 0.5
  const place = [letter, WIDE / 2 + (l - r) / 2, top + SIDE / 2 + (a - d) / 2]
  brush.fillText(...place)
  brush.strokeText(...place)
  return canvas
}

// Each is drawn once and kept, so that dragging stays light
const kept = new Map()
function pin(ground, temple, lamp, lit) {
  const key = `${temple.name}|${temple.at}|${lamp}|${lit}`
  if (kept.has(key)) return kept.get(key)
  const got = make(ground, temple, lamp, lit)
  // Not before the letters have come
  if (document.fonts.check("20px 'Ravi Balur'", 'த')) kept.set(key, got)
  return got
}

/** The temples on their places. The chosen one comes last */
export function drawTemples(brush, ground, view, w, h, lamp, chosen, without) {
  const world = 256 * 2 ** view.z
  const all = temples(ground, view.z).filter(({ name }) => name !== chosen)
  const one = ground.holy.find(({ name }) => name === chosen)
  for (const temple of one ? [...all, one] : all) {
    if (without?.(temple)) continue
    const x = (temple.flat[0] - view.x) * world + w / 2
    const y = (temple.flat[1] - view.y) * world + h / 2
    if (x < -20 || x > w + 20 || y < -10 || y > h + 50) continue
    const by = temple === one ? 1.2 : 1
    brush.drawImage(pin(ground, temple, lamp, temple === one), x - (WIDE / 2) * by, y - (HIGH - 6) * by, WIDE * by, HIGH * by)
  }
}
