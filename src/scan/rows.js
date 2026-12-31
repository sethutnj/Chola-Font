import { describe, grooves, parts, shrink, SIZE } from './letters.js'
import { PIECES, shapes } from './tamil.js'

// Reads carved stone the way a person does: first the rows, then where one letter ends and
// the next begins, and only then which letter each is. Every likely cut is tried; those are kept
// whose pieces look most like whole letters to the trained reader and to the font's own letters,
// and which follow each other as letters do in the published inscriptions.

const THICK = 4.5 // how wide the grooves are where they are looked for
const TALL = 40 // about how high a letter stands there
const LEAN = 0.1 // how far a row may lean
const EXTRA = 9 // what the reader is told beside the letter's shape: its size and place in the row
// Sizes the picture is looked at in: the length of its short side
const SIDES = [70, 95, 130, 170, 220, 280, 340, 420, 500, 600, 700, 850, 1030, 1250, 1500]
const USUAL = 700 // larger ones are for a whole wall, whose letters are too small for the first look
const WEAK = 50 // so they are tried when the others read no better than this
const CLEARLY = 4 // and must read this many times better, as specks too look like letters there
const SAMPLE = 3 // rows read to find the right size
const JUNK = 0.97

// How the pieces are weighed against each other
const FLOOR = 0.3
const LETTER = 4
const EACH = 0.8
const ORDER = 0.5
const FONT = 0.5
const FINE = 0.9
const BEAM = 12
const LEAST = 0.12
const HINT = 0.8 // how far the first reading's letter size is believed
const KEY = 1 // pieces that differ by a point or so are one
const TRY = 14 // letters the font is tried with
const FIT_LOW = 0.6
const FIT_WIDE = 0.3

function resize(picture, scale) {
  if (scale <= 1) return shrink(picture, scale)
  const { width: w, height: h, data } = picture
  const width = Math.round(w * scale)
  const height = Math.round(h * scale)
  const out = new Float32Array(width * height)
  for (let y = 0; y < height; y++) {
    const v = Math.min(h - 1.001, Math.max(0, (y + 0.5) / scale - 0.5))
    const j = Math.floor(v)
    const b = v - j
    for (let x = 0; x < width; x++) {
      const u = Math.min(w - 1.001, Math.max(0, (x + 0.5) / scale - 0.5))
      const i = Math.floor(u)
      const a = u - i
      const p = j * w + i
      out[y * width + x] = (data[p] * (1 - a) + data[p + 1] * a) * (1 - b) + (data[p + w] * (1 - a) + data[p + w + 1] * a) * b
    }
  }
  return { width, height, data: out }
}

function smooth(list, r) {
  const out = new Float32Array(list.length)
  let sum = 0
  for (let i = -r; i < list.length; i++) {
    sum += (list[i + r] ?? 0) - (list[i - r - 1] ?? 0)
    if (i >= 0) out[i] = sum / (2 * r + 1)
  }
  return out
}

// The lean at which the carving gathers most into bands, and the middle of each band
function findRows(mask, width, height) {
  const ink = []
  for (let i = 0; i < mask.length; i++) if (mask[i]) ink.push(i)
  let best = null
  for (let k = -5; k <= 5; k++) {
    const lean = (k / 5) * LEAN
    const off = Math.ceil((Math.abs(lean) * width) / 2)
    const sum = new Float32Array(height + 2 * off + 2)
    for (const i of ink) {
      const x = i % width
      sum[Math.round((i - x) / width - lean * (x - width / 2)) + off]++
    }
    const soft = smooth(smooth(sum, 6), 6)
    let square = 0
    let all = 0
    for (const s of soft) {
      square += s * s
      all += s
    }
    const worth = square / soft.length - (all / soft.length) ** 2
    if (!best || worth > best.worth * 1.02) best = { worth, lean, off, soft }
  }
  const { soft, off, lean } = best
  const top = Math.max(...soft)
  const peaks = []
  for (const y of [...soft.keys()].sort((a, b) => soft[b] - soft[a])) {
    if (!top || soft[y] < top * 0.22) break
    if (soft[y] < (soft[y - 1] ?? 0) || soft[y] < (soft[y + 1] ?? 0)) continue
    if (peaks.every((p) => Math.abs(p - y) > TALL * 1.05)) peaks.push(y)
  }
  return { lean, middles: peaks.sort((a, b) => a - b).map((y) => y - off) }
}

// The picture at one size: its grooves and its rows
function look(picture, side) {
  const scale = side / Math.min(picture.width, picture.height)
  const at = resize(picture, scale)
  const { width, height } = at
  const mask = new Uint8Array(width * height)
  // Specks are left out
  for (const { points } of parts(grooves(at, THICK, false), width, height)) {
    if (points.length > THICK * THICK * 1.5) for (const p of points) mask[p] = 1
  }
  return { side, scale, width, height, mask, ...findRows(mask, width, height) }
}

// Everything in one row that may be a letter
function pieces({ mask, width, height, scale, lean, middles }, r, judge) {
  const middle = middles[r]
  const line = (x) => middle + lean * (x - width / 2)
  const above = Math.min(TALL * 1.15, r ? (middle - middles[r - 1]) * 0.75 : Infinity)
  const below = Math.min(TALL * 1.15, r < middles.length - 1 ? (middles[r + 1] - middle) * 0.75 : Infinity)
  const near = TALL * 0.62
  const ink = new Float32Array(width)
  for (let x = 0; x < width; x++) {
    const c = line(x)
    for (let y = Math.max(0, Math.round(c - TALL / 2)); y < Math.min(height, c + TALL / 2); y++) ink[x] += mask[y * width + x]
  }
  // A cut may go wherever there is less carving than on either side
  const soft = smooth(ink, 1)
  const cuts = [0]
  for (let x = 1; x < width - 1; x++) {
    let low = soft[x] < TALL / 2
    for (let d = -3; d <= 3 && low; d++) low = !(soft[x + d] < soft[x] || (d < 0 && soft[x] > 0 && soft[x + d] === soft[x]))
    if (low && (soft[x] > 0 || soft[x - 1] > 0 || soft[x + 1] > 0 || x - cuts.at(-1) > 12)) cuts.push(x)
  }
  cuts.push(width)

  const found = []
  const seen = new Set()
  for (let i = 0; i < cuts.length; i++) {
    for (let j = i + 1; j < cuts.length; j++) {
      const [from, to] = [cuts[i], cuts[j]]
      if (to - from < 7) continue
      if (to - from > TALL * 2.1) break
      // With and without what stands over and hangs under the row
      for (const [up, down] of [[above, below], [near, near], [above, near], [near, below]]) {
        const part = { points: [], x0: width, y0: height, x1: 0, y1: 0 }
        for (let x = from; x < to; x++) {
          const c = line(x)
          for (let y = Math.max(0, Math.round(c - up)); y < Math.min(height, c + down); y++) {
            if (!mask[y * width + x]) continue
            part.points.push(y * width + x)
            if (x < part.x0) part.x0 = x
            if (x >= part.x1) part.x1 = x + 1
            if (y < part.y0) part.y0 = y
            if (y >= part.y1) part.y1 = y + 1
          }
        }
        const { points, x0, y0, x1, y1 } = part
        const h = y1 - y0
        const w = x1 - x0
        if (points.length < 50 || h < TALL * 0.35) continue
        const key = [x0, y0, x1, y1].map((v) => v >> KEY).join()
        if (seen.has(key)) continue
        seen.add(key)
        // Carving that runs on over a cut tells that the cut is in the wrong place
        let left = 0
        let right = 0
        for (let y = y0; y < y1; y++) {
          if (from > 0 && mask[y * width + from] && mask[y * width + from - 1]) left++
          if (to < width && mask[y * width + to] && mask[y * width + to - 1]) right++
        }
        const c = line((x0 + x1) / 2)
        const got = judge(part, width, [
          h / TALL, w / TALL, (y0 - c) / TALL, (y1 - c) / TALL, left / 10, right / 10,
          points.length / (w * h), (x0 - from) / 20, (to - x1) / 20,
        ])
        if (got) found.push({ ...got, from: x0, to: x1, part, width, box: [x0, y0, x1, y1].map((v) => v / scale) })
      }
    }
  }
  return found
}

// weights: Int8Array as for `makeReader`, but this reader is also told a piece's size and place
export function makeJudge({ hidden, scales }, names, weights) {
  const ins = SIZE + EXTRA
  const outs = names.length
  let at = 0
  const take = (n, scale) => Float32Array.from(weights.subarray(at, (at += n)), (v) => v * scale)
  const w1 = take(ins * hidden, scales[0])
  const b1 = take(hidden, scales[1])
  const w2 = take(hidden * outs, scales[2])
  const b2 = take(outs, scales[3])
  const last = outs - 1
  return (part, stride, extra) => {
    const x = describe(part, stride)
    const h = Float32Array.from(b1)
    for (let i = 0; i < ins; i++) {
      const v = i < SIZE ? x[i] : extra[i - SIZE]
      if (!v) continue
      for (let j = 0, q = i * hidden; j < hidden; j++) h[j] += v * w1[q + j]
    }
    const y = Float32Array.from(b2)
    for (let j = 0; j < hidden; j++) {
      const v = h[j]
      if (v <= 0) continue
      for (let k = 0, q = j * outs; k < outs; k++) y[k] += v * w2[q + k]
    }
    const top = Math.max(...y)
    let total = 0
    for (let k = 0; k < outs; k++) total += y[k] = Math.exp(y[k] - top)
    // The last one is no letter at all
    const none = y[last] / total
    if (none > JUNK) return null
    const likely = [...names.keys()].slice(0, last).sort((a, b) => y[b] - y[a]).slice(0, TRY)
    const options = likely
      .slice(0, 6)
      .map((k) => ({ name: names[k], share: y[k] / total }))
      .filter(({ share }) => share > 0.004)
    return options.length ? { options, none, likely: new Set(likely.map((k) => names[k])) } : null
  }
}

// How much likelier a letter is after the two before it than anywhere: from the published texts
export function makeOrder(texts) {
  const counts = [new Map(), new Map(), new Map()]
  const befores = [new Map(), new Map()]
  const add = (map, key) => map.set(key, (map.get(key) ?? 0) + 1)
  let all = 0
  for (const { lines } of texts) {
    let [a, b] = ['', '']
    for (const [, words] of lines) {
      for (const word of words.split(' ')) {
        if (word === '•') continue
        for (const c of shapes(word)) {
          all++
          add(counts[0], c)
          add(counts[1], `${b}|${c}`)
          add(counts[2], `${a}|${b}|${c}`)
          add(befores[0], b)
          add(befores[1], `${a}|${b}`)
          a = b
          b = c
        }
      }
    }
  }
  const one = (c) => ((counts[0].get(c) ?? 0) + 0.5) / (all + 0.5 * counts[0].size)
  const two = (b, c) => ((counts[1].get(`${b}|${c}`) ?? 0) + 8 * one(c)) / ((befores[0].get(b) ?? 0) + 8)
  const three = (a, b, c) => ((counts[2].get(`${a}|${b}|${c}`) ?? 0) + 6 * two(b, c)) / ((befores[1].get(`${a}|${b}`) ?? 0) + 6)
  return (a, b, name) => {
    const names = PIECES[name] ?? [name]
    let sum = 0
    for (const c of names) {
      sum += Math.log(three(a, b, c) / one(c))
      a = b
      b = c
    }
    return { gain: Math.max(-3, Math.min(3, sum / names.length)), a, b }
  }
}

// The row's best reading: pieces side by side, whichever together are worth most
function best(found, order) {
  const list = found.filter(({ options }) => options[0].share > 0.1).sort((a, b) => a.to - b.to)
  const ends = [{ to: -Infinity, heads: [{ score: 0, a: '', b: '', path: null }] }]
  for (const piece of list) {
    let e = ends.length - 1
    while (e > 0 && ends[e].to > piece.from + 2) e--
    const now = [...ends.at(-1).heads]
    const size = (piece.to - piece.from) / TALL
    for (const head of ends[e].heads) {
      for (const option of piece.options) {
        if (option.share < 0.02) continue
        const next = order ? order(head.a, head.b, option.name) : { gain: 0, a: '', b: '' }
        now.push({
          score: head.score + size * (option.share - FLOOR) * LETTER + next.gain * ORDER - EACH,
          a: next.a,
          b: next.b,
          path: { piece, option, before: head.path },
        })
      }
    }
    const kept = new Map()
    for (const head of now.sort((p, q) => q.score - p.score)) {
      const key = `${head.a}|${head.b}`
      if (!kept.has(key)) kept.set(key, head)
      if (kept.size === BEAM) break
    }
    const heads = [...kept.values()]
    if (ends.at(-1).to === piece.to) ends.at(-1).heads = heads
    else ends.push({ to: piece.to, heads })
  }
  const top = ends.at(-1).heads[0]
  const letters = []
  for (let p = top.path; p; p = p.before) {
    letters.unshift({ box: p.piece.box, dot: false, options: [p.option, ...p.piece.options.filter((o) => o !== p.option)] })
  }
  return { score: top.score, letters }
}

const fitting = (picture) => SIDES.filter((side) => side <= Math.min(picture.width, picture.height) * 2.2)

// Looks at one picture in one size at a time, so several helpers can share the work.
// judge: from `makeJudge`; fitter: from `makeFitter`; order: from `makeOrder`
export function makeLooker(picture, { judge, fitter, order }) {
  const sizes = fitting(picture)
  const views = new Map()
  const view = (n) => {
    if (!views.has(n)) views.set(n, { ...look(picture, sizes[n]), rows: [] })
    return views.get(n)
  }
  const row = (v, r) => (v.rows[r] ??= pieces(v, r, judge))
  // The font's letters laid over what may be a letter
  const compare = ({ part, width, likely, ...piece }) => {
    const shares = new Map(piece.options.map(({ name, share }) => [name, share * (1 - FONT)]))
    for (const { name, fit } of fitter(part, width, likely)) {
      shares.set(name, (shares.get(name) ?? 0) + FONT * (1 - piece.none) * Math.max(0, (fit - FIT_LOW) / FIT_WIDE))
    }
    const options = [...shares].map(([name, share]) => ({ name, share: Math.min(1, share) }))
    return { ...piece, options: options.sort((a, b) => b.share - a.share).slice(0, 6) }
  }
  return {
    // How well a few of the rows read at this size
    weigh(n) {
      const v = view(n)
      const count = v.middles.length
      const some = count <= SAMPLE ? [...v.middles.keys()] : Array.from({ length: SAMPLE }, (_, i) => Math.floor(((i + 0.5) * count) / SAMPLE))
      const sum = some.reduce((s, r) => s + best(row(v, r), order).score, 0)
      return some.length ? ((sum * count) / some.length) * (400 / v.side) ** FINE : 0
    },
    // All that may be letters at this size, row by row
    find(n) {
      const v = view(n)
      const rows = v.middles.map((_, r) => row(v, r).filter(({ options }) => options[0].share > LEAST).map(compare))
      return { side: v.side, scale: v.scale, width: v.width, lean: v.lean, middles: v.middles, rows }
    },
  }
}

// Reads a picture of carved stone. ask(what, n): what a looker's `weigh` or `find` says of size n,
// perhaps later; tall: how high the letters are, as far as is known.
// Gives { lines, plain }: lines as `readPicture` does, and the same read without the letters' usual order
export async function readRows(picture, { ask, order, tall = 0 }) {
  const small = Math.min(picture.width, picture.height)
  const sizes = fitting(picture)
  let main = 0
  let most = -1
  const reads = new Map()
  // The right size is the one at which the rows read best
  const weigh = async (list) => {
    const found = await Promise.all(list.filter((n) => sizes[n]).map(async (n) => ({ n, worth: await ask('weigh', n) })))
    for (const { n, worth } of found) {
      reads.set(n, worth)
      const off = tall ? Math.abs(Math.log((tall * sizes[n]) / small / TALL)) : 0
      const w = worth * (1 - HINT * Math.min(1, off))
      if (w > most) [main, most] = [n, w]
    }
  }
  if (!sizes.length) return { lines: [], plain: [] }
  const usual = sizes.filter((side) => side <= USUAL).length
  await weigh([...Array(usual).keys()].filter((n) => n % 2 === 0))
  await weigh([main - 1, main + 1].filter((n) => n < usual))
  let end = usual
  const first = main
  // The first look's letter size is not heeded here: it may come from a few specks
  const known = Math.max(...reads.values())
  if (known < WEAK && sizes.length > usual) {
    const large = [...sizes.keys()].slice(usual)
    await weigh(large)
    const top = large.reduce((a, b) => (reads.get(b) > reads.get(a) ? b : a))
    if (reads.get(top) > known * CLEARLY) [main, end] = [top, sizes.length]
    else main = first
  }
  // The sizes on either side show some letters better: their pieces join in
  const [v, ...others] = await Promise.all([main, main - 1, main + 1].filter((n) => n >= 0 && n < end).map((n) => ask('find', n)))
  const rows = v.rows.map((list) => [...list])
  for (const o of rows.length ? others : []) {
    const by = v.side / o.side
    o.middles.forEach((middle, r) => {
      for (const p of o.rows[r]) {
        const x = (p.from + p.to) / 2
        const y = (middle + o.lean * (x - o.width / 2)) * by
        const far = v.middles.map((m) => Math.abs(m + v.lean * (x * by - v.width / 2) - y))
        const near = far.indexOf(Math.min(...far))
        if (far[near] < TALL * 0.35) rows[near].push({ ...p, from: p.from * by, to: p.to * by })
      }
    })
  }
  const read = (by) =>
    rows
      .map((list) => best(list, by).letters)
      .filter((line) => line.length)
      .map((line) => line.map((l, i) => ({ ...l, gap: i > 0 && l.box[0] - line[i - 1].box[2] > (TALL * 0.62) / v.scale })))
  return { lines: read(order), plain: read(null) }
}
