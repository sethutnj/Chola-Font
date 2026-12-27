import { findLetters, join, shrink } from './letters.js'

const LEAST = 0.3
const DOUBT = 0.35
// Grooves are looked for at a size where they are about this wide: quick, and the grain is gone
export const GROOVE = 4.5

// Where a run of letters may be cut: the columns with the least carving in them
function cut(part, stride, tall) {
  const wide = part.x1 - part.x0
  if (wide < tall * 0.6) return [part]
  const ink = new Float32Array(wide)
  for (const p of part.points) ink[(p % stride) - part.x0]++
  const soft = ink.map((v, i) => (ink[i - 1] ?? v) + v * 2 + (ink[i + 1] ?? v))
  const near = Math.max(2, Math.round(tall * 0.14))
  const cuts = []
  for (const i of [...soft.keys()].sort((a, b) => soft[a] - soft[b])) {
    if (cuts.length === 6) break
    if (i < near || i > wide - near || cuts.some((c) => Math.abs(c - i) < near * 1.6)) continue
    if (soft[i] <= Math.min(soft[i - near], soft[i + near])) cuts.push(i)
  }
  if (!cuts.length) return [part]
  const ends = [...cuts.sort((a, b) => a - b), wide]
  const bins = ends.map(() => ({ points: [], x0: Infinity, y0: Infinity, x1: 0, y1: 0 }))
  for (const p of part.points) {
    const x = p % stride
    const y = (p - x) / stride
    const bin = bins[ends.findIndex((e) => x - part.x0 < e)]
    bin.points.push(p)
    bin.x0 = Math.min(bin.x0, x)
    bin.x1 = Math.max(bin.x1, x + 1)
    bin.y0 = Math.min(bin.y0, y)
    bin.y1 = Math.max(bin.y1, y + 1)
  }
  bins[0].dot = part.dot
  return bins.filter((b) => b.points.length)
}

// Letters that run together are cut and broken ones joined, whichever way reads best
function letters(parts, stride, tall, reader) {
  const read = (part) => {
    const all = reader(part, stride)
    // The reader learned from far more scratches than a letter-shaped piece deserves
    const scratch = all.find((o) => !o.name)?.share ?? 0
    const rest = 1 - scratch * (1 - DOUBT)
    const options = all.filter((o) => o.name).map((o) => ({ ...o, share: o.share / rest }))
    // What still looks most like a scratch is worth nothing
    return { part, options, share: options[0].share > (scratch * DOUBT) / rest ? options[0].share : 0 }
  }
  const pieces = parts.flatMap((part) => {
    const whole = read(part)
    return whole.share > 0.85 ? [{ part, whole }] : cut(part, stride, tall).map((p) => ({ part: p }))
  })
  const best = [{ score: 0 }]
  for (let i = 1; i <= pieces.length; i++) {
    best[i] = { score: best[i - 1].score, from: i - 1 }
    let part = null
    for (let j = i - 1; j >= 0 && j >= i - 5; j--) {
      if (part && part.x0 - pieces[j].part.x1 > tall * 0.16) break
      part = part ? join(pieces[j].part, part) : pieces[j].part
      if (part.x1 - part.x0 > tall * 2.4 && j < i - 1) break
      const got = pieces[j].whole && j === i - 1 ? pieces[j].whole : read(part)
      const score = best[j].score + part.points.length * (got.share - 0.12)
      if (got.share >= LEAST && score > best[i].score) best[i] = { score, from: j, got }
    }
  }
  const out = []
  for (let i = pieces.length; i > 0; i = best[i].from) if (best[i].got) out.unshift(best[i].got)
  return out
}

// Colours from a canvas as one brightness for each point
export function toPicture({ width, height, data }) {
  // Red earth in the grooves shows best in green and blue
  const grey = new Uint8Array(width * height)
  for (let i = 0; i < grey.length; i++) grey[i] = (data[i * 4] * 26 + data[i * 4 + 1] * 128 + data[i * 4 + 2] * 102) >> 8
  return { width, height, data: grey }
}

// Reads a picture: lines of { options, dot, gap, box }, with how sure it is over all
export function readPicture(picture, reader) {
  const one = (light, thick, from = picture) => {
    const { lines, tall, width } = findLetters(from, { light, thick })
    const scale = picture.width / from.width
    return lines.map((parts) =>
      letters(parts, width, tall, reader).map(({ part, options }) => ({
        options,
        dot: Boolean(part.dot),
        box: [part.x0, part.y0, part.x1, part.y1].map((v) => v * scale),
      })),
    )
  }

  // Clean writing first: dark, or light as with chalk
  const clean = [false, true].map((light) => arrange(one(light, 0).flat()))
  const best = worth(clean[1]) > worth(clean[0]) ? clean[1] : clean[0]
  if (best.sure > 0.85 && best.count > 1) return best

  // Then grooves in rough stone, narrow to wide. Each width shows some letters
  // better than the others, so the surest of all of them are kept.
  const small = Math.min(picture.width, picture.height)
  const found = [75, 50, 34, 23, 16, 11].flatMap((n) => one(false, GROOVE, shrink(picture, (n * GROOVE) / small)).flat())
  const size = ({ box }) => (box[2] - box[0]) * (box[3] - box[1])
  const rank = (l) => l.options[0].share + 0.12 * Math.log(size(l) / (small * small))
  const kept = []
  for (const l of found.sort((a, b) => rank(b) - rank(a))) {
    const clear = kept.every((k) => {
      const w = Math.min(l.box[2], k.box[2]) - Math.max(l.box[0], k.box[0])
      const h = Math.min(l.box[3], k.box[3]) - Math.max(l.box[1], k.box[1])
      return w <= 0 || h <= 0 || w * h < 0.3 * Math.min(size(l), size(k))
    })
    if (clear) kept.push(l)
  }
  const carved = arrange(kept)
  return worth(carved) >= worth(best) ? carved : best
}

// Many letters read well are worth most; doubtful ones count against a reading
const worth = ({ lines }) => lines.flat().reduce((s, l) => s + l.options[0].share - 0.5, 0)

// Loose letters as lines, top to bottom and left to right, with the gaps between words
function arrange(found) {
  if (!found.length) return { lines: [], sure: 0, count: 0 }
  const high = (l) => l.box[3] - l.box[1]
  const middle = (l) => (l.box[1] + l.box[3]) / 2
  const heights = found.map(high).sort((a, b) => a - b)
  const tall = heights[heights.length >> 1]
  // Specks and stains far from the size of the rest are not letters
  const good = found.filter((l) => high(l) > tall * 0.4 && high(l) < tall * 2.6)
  const lines = []
  for (const l of [...good].sort((a, b) => a.box[0] - b.box[0])) {
    // Rows on a wall lean, so a letter is measured against the end of its row
    const near = lines
      .map((line) => ({ line, far: Math.abs(middle(line.at(-1)) - middle(l)) }))
      .sort((a, b) => a.far - b.far)[0]
    if (near && near.far < tall * 0.6) near.line.push(l)
    else lines.push([l])
  }
  const mean = (line) => line.reduce((s, l) => s + middle(l), 0) / line.length
  lines.sort((a, b) => mean(a) - mean(b))
  const rows = (lines.length > 1 && lines.some((l) => l.length > 1) ? lines.filter((l) => l.length > 1) : lines).map((line) =>
    line.map((l, i) => ({ ...l, gap: i > 0 && l.box[0] - line[i - 1].box[2] > tall * 0.62 })),
  )
  const all = rows.flat()
  return { lines: rows, sure: all.reduce((s, l) => s + l.options[0].share, 0) / all.length, count: all.length }
}
