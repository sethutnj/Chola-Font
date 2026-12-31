// Finds the letters in a picture of an inscription. Everything happens on the phone.
// A picture here is { width, height, data }, one brightness 0–255 for each point.

// Sums over any rectangle in four steps
function sums({ width, height, data }, square) {
  const s = new Float64Array((width + 1) * (height + 1))
  for (let y = 0; y < height; y++) {
    let row = 0
    for (let x = 0; x < width; x++) {
      const v = data[y * width + x]
      row += square ? v * v : v
      s[(y + 1) * (width + 1) + x + 1] = s[y * (width + 1) + x + 1] + row
    }
  }
  return (x0, y0, x1, y1) =>
    s[y1 * (width + 1) + x1] - s[y0 * (width + 1) + x1] - s[y1 * (width + 1) + x0] + s[y0 * (width + 1) + x0]
}

// The picture made smaller, each point the average of what it covers
export function shrink(picture, scale) {
  if (scale >= 1) return picture
  const width = Math.max(1, Math.round(picture.width * scale))
  const height = Math.max(1, Math.round(picture.height * scale))
  const sum = sums(picture)
  const data = new Float32Array(width * height)
  for (let y = 0; y < height; y++) {
    const y0 = Math.floor((y * picture.height) / height)
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * picture.height) / height))
    for (let x = 0; x < width; x++) {
      const x0 = Math.floor((x * picture.width) / width)
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * picture.width) / width))
      data[y * width + x] = sum(x0, y0, x1, y1) / ((x1 - x0) * (y1 - y0))
    }
  }
  return { width, height, data }
}

function blur(picture, r) {
  const { width, height } = picture
  let from = picture
  // Three plain averages are close to a true soft blur
  for (let n = 0; n < 3; n++) {
    const sum = sums(from)
    const data = new Float32Array(width * height)
    for (let y = 0; y < height; y++) {
      const y0 = Math.max(0, y - r)
      const y1 = Math.min(height, y + r + 1)
      for (let x = 0; x < width; x++) {
        const x0 = Math.max(0, x - r)
        const x1 = Math.min(width, x + r + 1)
        data[y * width + x] = sum(x0, y0, x1, y1) / ((x1 - x0) * (y1 - y0))
      }
    }
    from = { width, height, data }
  }
  return from
}

// Points clearly darker (or lighter) than what lies around them
function strokes(picture, reach, light) {
  const { width, height, data } = picture
  const sum = sums(picture)
  const sum2 = sums(picture, true)
  const all = width * height
  const mean = sum(0, 0, width, height) / all
  const spread = Math.sqrt(Math.max(0, sum2(0, 0, width, height) / all - mean * mean))
  const mask = new Uint8Array(all)
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - reach)
    const y1 = Math.min(height, y + reach + 1)
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - reach)
      const x1 = Math.min(width, x + reach + 1)
      const n = (x1 - x0) * (y1 - y0)
      const m = sum(x0, y0, x1, y1) / n
      const dev = Math.sqrt(Math.max(0, sum2(x0, y0, x1, y1) / n - m * m))
      const far = light ? data[y * width + x] - m : m - data[y * width + x]
      if (far > 0.55 * dev && far > 0.35 * spread && far > 4) mask[y * width + x] = 1
    }
  }
  return mask
}

// Carved lines on rough stone: long dark (or light) lines about `thick` wide, however faint,
// while the grain of the stone, which has no direction, is averaged away
// The picture with its edge drawn out, so lines close to it are followed to their end
function widen({ width, height, data }, by) {
  const w = width + 2 * by
  const h = height + 2 * by
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    const v = Math.min(height - 1, Math.max(0, y - by)) * width
    for (let x = 0; x < w; x++) out[y * w + x] = data[v + Math.min(width - 1, Math.max(0, x - by))]
  }
  return { width: w, height: h, data: out }
}

export function grooves(small, thick, light) {
  const by = Math.ceil(thick * 1.2) + 1
  const picture = widen(small, by)
  const mask = follow(picture, thick, light)
  const out = new Uint8Array(small.width * small.height)
  for (let y = 0; y < small.height; y++) {
    const from = (y + by) * picture.width + by
    out.set(mask.subarray(from, from + small.width), y * small.width)
  }
  return out
}

function follow(picture, thick, light) {
  const { width, height } = picture
  const { data } = blur(picture, Math.max(1, Math.round(thick / 5)))
  const best = new Float32Array(width * height)
  const lines = 12
  const reach = Math.max(2, Math.round(thick * 1.1))
  const side = thick * 1.15
  const along = new Float32Array(width * height)
  for (let t = 0; t < lines; t++) {
    const dx = Math.cos((t * Math.PI) / lines)
    const dy = Math.sin((t * Math.PI) / lines)
    const steps = []
    for (let k = -reach; k <= reach; k += 1.5) steps.push([Math.round(k * dx), Math.round(k * dy)])
    // Away from the edges a plain sum over the same few places does
    const flat = Int32Array.from(steps, ([i, j]) => j * width + i)
    const count = steps.length
    for (let y = 0; y < height; y++) {
      const inner = y >= reach && y < height - reach
      for (let x = 0; x < width; x++) {
        let sum = 0
        const p = y * width + x
        if (inner && x >= reach && x < width - reach) {
          for (let k = 0; k < count; k++) sum += data[p + flat[k]]
        } else {
          for (const [i, j] of steps) {
            const u = x + i < 0 ? 0 : x + i >= width ? width - 1 : x + i
            const v = y + j < 0 ? 0 : y + j >= height ? height - 1 : y + j
            sum += data[v * width + u]
          }
        }
        along[p] = sum / count
      }
    }
    const sx = Math.round(-dy * side)
    const sy = Math.round(dx * side)
    for (let y = Math.abs(sy); y < height - Math.abs(sy); y++) {
      for (let x = Math.abs(sx); x < width - Math.abs(sx); x++) {
        const p = y * width + x
        const a = along[p + sy * width + sx]
        const b = along[p - sy * width - sx]
        // Both sides must differ, or it is only the edge of a shadow
        const far = light ? along[p] - Math.max(a, b) : Math.min(a, b) - along[p]
        const mean = light ? along[p] - (a + b) / 2 : (a + b) / 2 - along[p]
        const force = far * 0.6 + mean * 0.4
        if (far > 0 && force > best[p]) best[p] = force
      }
    }
  }
  // Clear lines first, then the fainter points that carry them on
  const sorted = best.filter((v, i) => i % 7 === 0).sort()
  const sure = sorted[Math.floor(sorted.length * 0.93)]
  const maybe = sure * 0.5
  const mask = new Uint8Array(width * height)
  if (sure < 1) return mask
  const stack = []
  for (let i = 0; i < best.length; i++) {
    if (best[i] >= sure) {
      mask[i] = 1
      stack.push(i)
    }
  }
  while (stack.length) {
    const p = stack.pop()
    const x = p % width
    if (x === 0 || x === width - 1) continue
    for (const q of [p - 1, p + 1, p - width, p + width]) {
      if (q >= 0 && q < mask.length && !mask[q] && best[q] >= maybe) {
        mask[q] = 1
        stack.push(q)
      }
    }
  }
  return mask
}

// Joined points as parts, each with its frame and its points
export function parts(mask, width, height) {
  const seen = new Uint8Array(mask.length)
  const found = []
  const stack = []
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || seen[i]) continue
    const points = []
    let [x0, y0, x1, y1] = [width, height, 0, 0]
    stack.push(i)
    seen[i] = 1
    while (stack.length) {
      const p = stack.pop()
      points.push(p)
      const x = p % width
      const y = (p - x) / width
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const u = x + dx
          const v = y + dy
          if (u < 0 || v < 0 || u >= width || v >= height) continue
          const q = v * width + u
          if (mask[q] && !seen[q]) {
            seen[q] = 1
            stack.push(q)
          }
        }
      }
    }
    found.push({ points, x0, y0, x1: x1 + 1, y1: y1 + 1 })
  }
  return found
}

export const join = (a, b) => ({
  points: a.points.concat(b.points),
  x0: Math.min(a.x0, b.x0),
  y0: Math.min(a.y0, b.y0),
  x1: Math.max(a.x1, b.x1),
  y1: Math.max(a.y1, b.y1),
  dot: a.dot || b.dot,
})
const high = (p) => p.y1 - p.y0
const wide = (p) => p.x1 - p.x0
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1]
const across = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)

// Lines of letters, top to bottom, each from left to right. A letter that stood
// under a dot (புள்ளி) has dot: true.
// thick: how wide the carved lines are, for rough stone; without it, clean writing.
export function findLetters(picture, { light = false, thick = 0 } = {}) {
  const { width, height } = picture
  const small = Math.min(width, height)
  const mask = thick
    ? grooves(picture, thick, light)
    : strokes(blur(picture, Math.max(1, Math.round(small / 300))), Math.max(8, Math.round(small / 9)), light)
  let all = parts(mask, width, height).filter((p) => p.points.length > Math.max(12, thick * thick * 1.5))
  // Frames, stains and long cracks fill the picture
  all = all.filter((p) => wide(p) < width * 0.92 && high(p) < height * 0.92)
  if (!all.length) return { lines: [], width, height }
  const big = Math.max(...all.map(high))
  const tall = middle(all.filter((p) => high(p) > big * 0.3).map(high))
  let letters = all.filter((p) => Math.max(high(p), wide(p)) > tall * 0.42)
  const bits = all.filter((p) => Math.max(high(p), wide(p)) <= tall * 0.42)

  // The signs of இ and ஈ are a bow over the letter, often apart from it
  for (const bow of [...letters].sort((a, b) => high(a) - high(b))) {
    if (high(bow) > tall * 0.7) break
    let under = null
    for (const p of letters) {
      if (p === bow || across(p, bow) < 0.6 * Math.min(wide(p), wide(bow))) continue
      const gap = p.y0 - bow.y1
      if (p.y0 <= bow.y0 || gap > tall * 0.22 || gap < -tall * 0.4) continue
      if (!under || p.y0 < under.y0) under = p
    }
    if (under) letters = letters.filter((p) => p !== bow && p !== under).concat(join(bow, under))
  }

  // Lines: a letter belongs to the line whose middle it covers
  const lines = []
  for (const p of [...letters].sort((a, b) => high(b) - high(a))) {
    const at = (p.y0 + p.y1) / 2
    const line = lines.find((l) => Math.abs(l.at - at) < tall * 0.62)
    if (line) {
      line.parts.push(p)
      line.at = line.parts.reduce((s, q) => s + (q.y0 + q.y1) / 2, 0) / line.parts.length
    } else lines.push({ at, parts: [p] })
  }
  lines.sort((a, b) => a.at - b.at)

  for (const line of lines) {
    line.parts.sort((a, b) => a.x0 - b.x0)
    // Pieces of one broken letter stand over each other
    const whole = []
    for (const p of line.parts) {
      const last = whole.at(-1)
      if (last && across(last, p) > 0.62 * Math.min(wide(last), wide(p))) whole[whole.length - 1] = join(last, p)
      else whole.push(p)
    }
    line.parts = whole
  }

  for (const b of bits) {
    if (b.points.length < tall * tall * 0.004) continue
    let best = null
    for (const line of lines) {
      line.parts.forEach((p, i) => {
        const dx = Math.max(0, p.x0 - b.x1, b.x0 - p.x1)
        const dy = Math.max(0, p.y0 - b.y1, b.y0 - p.y1)
        const far = Math.hypot(dx, dy)
        if (far < tall * 0.3 && (!best || far < best.far)) best = { far, line, i, dx, p }
      })
    }
    if (!best) continue
    const round = Math.min(wide(b), high(b)) / Math.max(wide(b), high(b)) > 0.5
    if (round && best.dx === 0 && b.y1 <= best.p.y0 + tall * 0.12) best.p.dot = true
    else if (round) best.line.parts[best.i] = join(best.p, b)
  }
  return { lines: lines.filter((l) => l.parts.length).map((l) => l.parts), width, height, tall }
}

// ---------- What a letter looks like, as numbers ----------
const SIDE = 40
const CELLS = 7
const TURNS = 6
export const SIZE = CELLS * CELLS * TURNS + 1

// The letter in a square of SIDE, softly scaled, its shape kept
function square(points, stride, x0, y0, w, h) {
  const out = new Float32Array(SIDE * SIDE)
  const scale = (SIDE - 6) / Math.max(w, h)
  const left = (SIDE - w * scale) / 2
  const top = (SIDE - h * scale) / 2
  const inside = new Uint8Array(w * h)
  for (const p of points) {
    const x = p % stride
    inside[((p - x) / stride - y0) * w + x - x0] = 1
  }
  // Each small square takes the share of ink over it
  const sum = sums({ width: w, height: h, data: inside })
  const step = 1 / scale
  const reach = Math.max(0.5, step * 0.75)
  for (let v = 0; v < SIDE; v++) {
    const cy = (v + 0.5 - top) / scale
    const a = Math.max(0, Math.round(cy - reach))
    const b = Math.min(h, Math.max(a + 1, Math.round(cy + reach)))
    if (cy < -reach || cy > h + reach || a >= h) continue
    for (let u = 0; u < SIDE; u++) {
      const cx = (u + 0.5 - left) / scale
      const c = Math.max(0, Math.round(cx - reach))
      const d = Math.min(w, Math.max(c + 1, Math.round(cx + reach)))
      if (cx < -reach || cx > w + reach || c >= w) continue
      out[v * SIDE + u] = sum(c, a, d, b) / ((d - c) * (b - a))
    }
  }
  return out
}

// Which way the edges run in each part of the square
export function describe({ points, x0, y0, x1, y1 }, stride) {
  const w = x1 - x0
  const h = y1 - y0
  const box = blur({ width: SIDE, height: SIDE, data: square(points, stride, x0, y0, w, h) }, 1).data
  const out = new Float32Array(SIZE)
  for (let y = 1; y < SIDE - 1; y++) {
    for (let x = 1; x < SIDE - 1; x++) {
      const gx = box[y * SIDE + x + 1] - box[y * SIDE + x - 1]
      const gy = box[(y + 1) * SIDE + x] - box[(y - 1) * SIDE + x]
      const force = Math.hypot(gx, gy)
      if (force < 0.01) continue
      const turn = (((Math.atan2(gy, gx) + Math.PI) / Math.PI) * TURNS) % TURNS
      const t0 = Math.floor(turn)
      const tf = turn - t0
      const cx = ((x + 0.5) / SIDE) * CELLS - 0.5
      const cy = ((y + 0.5) / SIDE) * CELLS - 0.5
      const bx = Math.floor(cx)
      const by = Math.floor(cy)
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 2; i++) {
          const c = bx + i
          const r = by + j
          if (c < 0 || r < 0 || c >= CELLS || r >= CELLS) continue
          const part = force * (i ? cx - bx : 1 - cx + bx) * (j ? cy - by : 1 - cy + by)
          const at = (r * CELLS + c) * TURNS
          out[at + t0] += part * (1 - tf)
          out[at + ((t0 + 1) % TURNS)] += part * tf
        }
      }
    }
  }
  let size = 0
  for (const v of out) size += v * v
  size = Math.sqrt(size) || 1
  for (let i = 0; i < SIZE; i++) out[i] = Math.sqrt(out[i] / size) * 2
  out[SIZE - 1] = Math.log(w / h)
  return out
}

// ---------- The trained reader ----------
// weights: Int8Array of [first layer, its offsets, second layer, its offsets], with their scales
export function makeReader({ names, hidden, scales, weights }) {
  const outs = names.length
  let at = 0
  const take = (n, scale) => {
    const part = Float32Array.from(weights.subarray(at, at + n), (v) => v * scale)
    at += n
    return part
  }
  const w1 = take(SIZE * hidden, scales[0])
  const b1 = take(hidden, scales[1])
  const w2 = take(hidden * outs, scales[2])
  const b2 = take(outs, scales[3])

  // The likeliest letters with their shares, the best first
  return (part, stride) => {
    const x = describe(part, stride)
    const h = new Float32Array(hidden)
    for (let j = 0; j < hidden; j++) {
      let v = b1[j]
      for (let i = 0; i < SIZE; i++) v += x[i] * w1[i * hidden + j]
      h[j] = v > 0 ? v : 0
    }
    const y = new Float32Array(outs)
    for (let k = 0; k < outs; k++) {
      let v = b2[k]
      for (let j = 0; j < hidden; j++) v += h[j] * w2[j * outs + k]
      y[k] = v
    }
    const top = Math.max(...y)
    let total = 0
    for (let k = 0; k < outs; k++) total += y[k] = Math.exp(y[k] - top)
    return names
      .map((name, k) => ({ name, share: y[k] / total }))
      .sort((a, b) => b.share - a.share)
      .slice(0, 6)
  }
}
