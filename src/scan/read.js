import { findLetters, join, shrink } from './letters.js'

const LEAST = 0.3
const DOUBT = 0.35
// How much the trained reader counts beside the matching, and what a poor and a good fit are
const LEARNED = 0.35
const FIT_LOW = 0.6
const FIT_HIGH = 0.9
const SURE = 0.3
const ENOUGH = 0.3
const NEAR = [0.87, 1, 1.15]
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

// Letters that run together are cut and broken ones joined, whichever way reads best.
// With `wholes` the uncut pieces come along too, for the matching to judge.
function letters(parts, stride, tall, reader, wholes) {
  const read = (part) => {
    const all = reader(part, stride)
    // The reader learned from far more scratches than a letter-shaped piece deserves
    const scratch = all.find((o) => !o.name)?.share ?? 0
    const rest = 1 - scratch * (1 - DOUBT)
    const options = all.filter((o) => o.name).map((o) => ({ ...o, share: o.share / rest }))
    // What still looks most like a scratch is worth nothing
    return { part, options, scratch, share: options[0].share > (scratch * DOUBT) / rest ? options[0].share : 0 }
  }
  const extra = []
  const pieces = parts.flatMap((part) => {
    const whole = read(part)
    if (whole.share > 0.85) return [{ part, whole }]
    if (wholes && whole.scratch < 0.97) extra.push(whole)
    return cut(part, stride, tall).map((p) => ({ part: p }))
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
  return [...out, ...extra.filter((e) => !out.some((o) => o.part === e.part))]
}

// How sure a fit makes it: scratches seldom fit any letter this well, true letters mostly do
const trust = (fit) => Math.min(1, Math.max(0, (fit - FIT_LOW) / (FIT_HIGH - FIT_LOW)))

// The trained reader's view of a letter and how well the font's letters cover it, together
function match(options, part, stride, fitter) {
  const names = new Map(options.map((o) => [o.name, { name: o.name, share: o.share * LEARNED * 0.5 }]))
  for (const { name, fit, box } of fitter(part, stride)) {
    names.set(name, { name, share: (names.get(name)?.share ?? 0) + trust(fit) * (1 - LEARNED * 0.5), box })
  }
  return [...names.values()].sort((a, b) => b.share - a.share)
}

// Colours from a canvas as one brightness for each point
export function toPicture({ width, height, data }) {
  // Red earth in the grooves shows best in green and blue
  const grey = new Uint8Array(width * height)
  for (let i = 0; i < grey.length; i++) grey[i] = (data[i * 4] * 26 + data[i * 4 + 1] * 128 + data[i * 4 + 2] * 102) >> 8
  return { width, height, data: grey }
}

// Reads a picture: lines of { options, dot, gap, box }, with how sure it is over all
// With a `fitter` carved letters are also matched with the font's, and the
// surer of the two readings is given, with the one before it as `first`: slower, for still pictures
export function readPicture(picture, reader, fitter) {
  const one = (light, thick, from = picture, fit = null) => {
    const { lines, tall, width } = findLetters(from, { light, thick })
    const scale = picture.width / from.width
    return lines.map((parts) =>
      letters(parts, width, tall, reader, fit).map(({ part, options }) => {
        const judged = fit ? match(options, part, width, fit) : options
        const box = judged[0].box ?? [part.x0, part.y0, part.x1, part.y1]
        return {
          options: judged.map(({ name, share }) => ({ name, share })),
          dot: Boolean(part.dot),
          box: box.map((v) => v * scale),
        }
      }),
    )
  }

  // Clean writing first: dark, or light as with chalk
  const clean = [false, true].map((light) => arrange(one(light, 0).flat()))
  const best = worth(clean[1]) > worth(clean[0]) ? clean[1] : clean[0]
  if (best.sure > 0.85 && best.count > 1) return { ...best, clean: true }

  // Then grooves in rough stone, narrow to wide
  const small = Math.min(picture.width, picture.height)
  const at = (n, fit) => one(false, GROOVE, shrink(picture, (n * GROOVE) / small), fit).flat()
  const size = ({ box }) => (box[2] - box[0]) * (box[3] - box[1])
  const shared = (a, b) => {
    const w = Math.min(a.box[2], b.box[2]) - Math.max(a.box[0], b.box[0])
    const h = Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1])
    return w <= 0 || h <= 0 ? 0 : w * h
  }
  // The surest letters that do not stand in each other's place, a whole one before its parts
  const pick = (found) => {
    const kept = []
    const rank = (l) => l.options[0].share + 0.12 * Math.log(size(l) / (small * small))
    for (const l of [...found].sort((a, b) => rank(b) - rank(a))) {
      if (kept.every((k) => shared(k, l) < 0.3 * Math.min(size(l), size(k)))) kept.push(l)
    }
    return kept
  }
  // Each width shows some letters better than the others
  const passes = [100, 75, 50, 34, 23, 16, 11].map((n) => ({ n, set: pick(at(n)) }))
  const learned = pick(passes.flatMap((p) => p.set))
  const quick = arrange(learned)
  if (worth(quick) < worth(best)) return best
  if (fitter && learned.length) {
    // The font's letters are laid over the carving at the width that suits it best and
    // those beside it: there whole letters are clear, not their pieces
    const good = ({ set }) => set.reduce((s, l) => s + Math.max(0, l.options[0].share - LEAST) * Math.sqrt(size(l)), 0)
    const main = Math.min(small / GROOVE, passes.reduce((a, b) => (good(b) > good(a) ? b : a)).n)
    const fits = NEAR.map((by) => at(main * by, fitter))
    // What each way of looking makes of one place
    const says = (set, l, name) =>
      set.reduce((m, k) => {
        if (shared(k, l) < 0.55 * Math.max(size(k), size(l))) return m
        return Math.max(m, k.options.find((o) => o.name === name)?.share ?? 0)
      }, 0)
    const all = [...learned, ...fits.flatMap((set) => set.filter((l) => l.options[0].share > SURE))].map((l) => {
      const names = new Set(l.options.map((o) => o.name))
      const options = [...names].map((name) => ({
        name,
        share: LEARNED * says(learned, l, name) + ((1 - LEARNED) * fits.reduce((s, set) => s + says(set, l, name), 0)) / fits.length,
      }))
      return { ...l, options: options.sort((a, b) => b.share - a.share) }
    })
    const matched = arrange(pick(all.filter((l) => l.options[0].share > ENOUGH)))
    // Some photos read better one way, some the other: the surer reading is taken,
    // unless it is sure only because it left most letters out
    if (matched.sure > quick.sure && matched.count > quick.count * 0.6) return { ...matched, first: quick.lines }
  }
  return quick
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
  const good = found.filter((l) => high(l) > tall * 0.4 && high(l) < tall * (l.options[0].share > 0.45 ? 3.6 : 2.6))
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
