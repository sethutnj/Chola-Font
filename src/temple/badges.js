// The first letter of a name: in a row of the list large on a soft petal, on the map white in a round of smoky glass (by lamp coloured on a white round), with
// the number of its inscriptions on a small amber round

const PETAL = new Path2D('M24 0C39 0 48 9 48 24S39 48 24 48H6a6 6 0 0 1-6-6V24C0 9 9 0 24 0z')

// Behind the letter, and the letter itself: blue, orange, green, rose, violet, teal, gold, brick
const DAY = [['#dcebfd', '#1a6fd0'], ['#fde4d0', '#b9531a'], ['#d9f1df', '#1f7f4c'], ['#fbdde7', '#b0305c'], ['#e7e0fb', '#6440bd'], ['#d2f0ef', '#0c7475'], ['#faebb9', '#836000'], ['#f8d9d3', '#a03426']]
const LAMP = [['#21384f', '#9ccbfb'], ['#4a3323', '#f6b98a'], ['#223f30', '#93dcb1'], ['#4b2636', '#f7a9c4'], ['#372e58', '#c8b6fb'], ['#1b4041', '#86dbd9'], ['#453a18', '#eed27a'], ['#4d2a25', '#f5aea2']]
export const TINTS = DAY.length

// A letter in the very middle, as large as fits in this much room, whatever its shape
function write(brush, letter, x, y, room, ink) {
  // Never in another font: the letter waits for its own
  if (!hasLetters()) return
  const measure = (tall) => {
    brush.font = `${tall}px 'Ravi Balur', cursive`
    const m = brush.measureText(letter)
    return [m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]
  }
  let [l, r, a, d] = measure(20)
  ;[l, r, a, d] = measure(20 * Math.min(room / (l + r), (room * 0.93) / (a + d), room / 14))
  brush.textAlign = 'left'
  brush.textBaseline = 'alphabetic'
  brush.fillStyle = brush.strokeStyle = ink
  brush.lineWidth = 0.6
  brush.fillText(letter, x + (l - r) / 2, y + (a - d) / 2)
  brush.strokeText(letter, x + (l - r) / 2, y + (a - d) / 2)
}

function sheet(canvas, w, h, dots) {
  canvas.width = w * dots
  canvas.height = h * dots
  const brush = canvas.getContext('2d')
  brush.scale(dots, dots)
  return brush
}

/** The petal of a row, 48 by 48 */
export function paintBadge(canvas, { tint, letter, lamp }, dots) {
  const brush = sheet(canvas, 48, 48, dots)
  const [face, ink] = (lamp ? LAMP : DAY)[tint]
  brush.fillStyle = face
  brush.fill(PETAL)
  write(brush, letter, 24, 24, 30, ink)
}

/** A point's sheet, and where on it its place is */
export const POINT = { wide: 62, high: 68, foot: 61 }

/** A point of the map: a round of glass above a dot on its place. many: how many inscriptions; lit: the chosen one, white,
 * by lamp in its colour;
 * small: it will be shown smaller, so the number is written larger */
export function paintPoint(canvas, { tint, letter, many = 0, lit = false, lamp = false, small = false }, dots) {
  const brush = sheet(canvas, POINT.wide, POINT.high, dots)
  const colour = DAY[tint][1]
  const [glass, ink] = lamp ? (lit ? [colour, '#ffffff'] : ['#ffffff', colour]) : lit ? ['#ffffff', '#15181d'] : ['rgb(44 49 58 / 80%)', '#ffffff']
  const round = (x, y, r) => {
    brush.beginPath()
    brush.arc(x, y, r, 0, 2 * Math.PI)
  }
  // The shade falls around the glass only, not through it
  const shaded = (x, y, r) => {
    brush.save()
    brush.beginPath()
    brush.rect(0, 0, POINT.wide, POINT.high)
    brush.arc(x, y, r, 0, 2 * Math.PI)
    brush.clip('evenodd')
    brush.shadowColor = 'rgb(15 25 45 / 45%)'
    brush.shadowBlur = 6 * dots
    brush.shadowOffsetY = 2 * dots
    brush.fillStyle = '#000'
    round(x, y, r)
    brush.fill()
    brush.restore()
    brush.fillStyle = glass
    round(x, y, r)
    brush.fill()
  }
  shaded(31, POINT.foot, 3.2)
  shaded(31, 30, 23)
  brush.strokeStyle = lamp ? '#ffffff' : lit ? 'rgb(20 30 45 / 12%)' : 'rgb(255 255 255 / 42%)'
  brush.lineWidth = lamp ? 2 : 1.2
  round(31, 30, 22.4)
  brush.stroke()
  // A king's has his coin in place of the letter, several inscriptions their number
  if (letter) write(brush, letter, 31, 30, 27, ink)
  if (!many) return
  if (!letter) {
    // Several inscriptions together: their number alone
    brush.fillStyle = ink
    brush.font = '700 21px system-ui, sans-serif'
    brush.textAlign = 'center'
    brush.textBaseline = 'middle'
    brush.fillText(many, 31, 31.5, 36)
    return
  }
  const r = small ? 12 : 10.5
  const x = 62 - r - 0.5
  brush.fillStyle = '#ffb938'
  round(x, r + 0.5, r)
  brush.fill()
  brush.fillStyle = '#2a1c04'
  brush.font = `700 ${small ? 16 : 13}px system-ui, sans-serif`
  brush.textAlign = 'center'
  brush.textBaseline = 'middle'
  brush.fillText(many, x, r + 1.2, 2 * r - 4)
}

// The browser calls a font it has not heard of yet ready too, so its own face is looked for
const ready = () => [...document.fonts].some(({ family, status }) => family.replace(/["']/g, '') === 'Ravi Balur' && status === 'loaded')
let given = false // the font could not be had; then any other will do
/** Whether the letters have come */
export const hasLetters = () => given || ready()

async function fetchLetters() {
  for (let i = 0; i < 50; i++) {
    try {
      await document.fonts.load("20px 'Ravi Balur'", 'த')
    } catch {
      break
    }
    if (ready()) return
    await new Promise((go) => setTimeout(go, 100))
  }
  given = !ready()
}
let coming
export const letters = () => (coming ??= fetchLetters())
