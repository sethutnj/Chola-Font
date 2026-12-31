// Lays the font's letters over a carved one, stretched and tilted a little, and tells
// how well each covers it. Masons differ in thickness and lean; the course of the line stays.

const GRID = 56
const REACH = 0.72
const POINTS = 80
// Ink outside the letter laid over it may be a crack that touches it: it counts less
const ASIDE = 0.5
const ROOM = 0.6

// The middle line of the strokes (Zhang and Suen's thinning)
function thin(mask, w, h) {
  let changed = true
  const drop = []
  while (changed) {
    changed = false
    for (let step = 0; step < 2; step++) {
      drop.length = 0
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x
          if (!mask[i]) continue
          const a = mask[i - w]
          const b = mask[i - w + 1]
          const c = mask[i + 1]
          const d = mask[i + w + 1]
          const e = mask[i + w]
          const f = mask[i + w - 1]
          const g = mask[i - 1]
          const k = mask[i - w - 1]
          const near = a + b + c + d + e + f + g + k
          if (near < 2 || near > 6) continue
          const turns =
            (!a && b) + (!b && c) + (!c && d) + (!d && e) + (!e && f) + (!f && g) + (!g && k) + (!k && a)
          if (turns !== 1) continue
          if (step ? (a && c && g) || (a && e && g) : (a && c && e) || (c && e && g)) continue
          drop.push(i)
        }
      }
      for (const i of drop) mask[i] = 0
      if (drop.length) changed = true
    }
  }
}

// Distance of every point to the nearest marked one, near enough
function distances(mask, w, h) {
  const far = new Float32Array(w * h)
  for (let i = 0; i < far.length; i++) far[i] = mask[i] ? 0 : 1e4
  const pass = (y0, y1, dy, x0, x1, dx) => {
    for (let y = y0; y !== y1; y += dy) {
      for (let x = x0; x !== x1; x += dx) {
        const i = y * w + x
        let v = far[i]
        const px = x - dx
        const py = y - dy
        const okx = px >= 0 && px < w
        if (okx) v = Math.min(v, far[y * w + px] + 1)
        if (py >= 0 && py < h) {
          v = Math.min(v, far[py * w + x] + 1)
          if (okx) v = Math.min(v, far[py * w + px] + 1.414)
          if (x + dx >= 0 && x + dx < w) v = Math.min(v, far[py * w + x + dx] + 1.414)
        }
        far[i] = v
      }
    }
  }
  pass(0, h, 1, 0, w, 1)
  pass(h - 1, -1, -1, w - 1, -1, -1)
  return far
}

// The same spread of tries every time, so a picture always reads the same
function dice(seed) {
  let s = seed
  const one = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
  return () => one() + one() + one() - 1.5
}

export function makeFitter(strokes) {
  const letters = strokes.map(([name, shape, text]) => {
    const n = text.length / 4
    const xs = new Float32Array(n)
    const ys = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      xs[i] = +text.slice(i * 4, i * 4 + 2) / 99 - 0.5
      ys[i] = +text.slice(i * 4 + 2, i * 4 + 4) / 99 - 0.5
    }
    // How far each place is from the letter's line, in parts of the letter's diagonal
    const long = Math.hypot(shape, 1)
    const field = new Float32Array(GRID * GRID)
    for (let v = 0; v < GRID; v++) {
      for (let u = 0; u < GRID; u++) {
        const x = ((u + 0.5) / GRID) * 2 * REACH - REACH
        const y = ((v + 0.5) / GRID) * 2 * REACH - REACH
        let best = 9
        for (let i = 0; i < n; i++) {
          const dx = ((x - xs[i]) * shape) / long
          const dy = (y - ys[i]) / long
          best = Math.min(best, dx * dx + dy * dy)
        }
        field[v * GRID + u] = Math.sqrt(best)
      }
    }
    return { name, shape, xs, ys, field }
  })

  // only: the names worth trying, when the reader has an idea; then fewer tries do
  return ({ points, x0, y0, x1, y1 }, stride, only = null) => {
    const pad = 4
    const w = x1 - x0 + 2 * pad
    const h = y1 - y0 + 2 * pad
    const mask = new Uint8Array(w * h)
    for (const p of points) {
      const x = p % stride
      mask[((p - x) / stride - y0 + pad) * w + x - x0 + pad] = 1
    }
    thin(mask, w, h)
    const far = distances(mask, w, h)
    let line = []
    for (let i = 0; i < mask.length; i++) if (mask[i]) line.push(i)
    if (line.length < 8) return []
    const step = Math.max(1, line.length / POINTS)
    line = Array.from({ length: Math.min(line.length, POINTS) }, (_, i) => line[Math.floor(i * step)])
    const px = Float32Array.from(line, (i) => i % w)
    const py = Float32Array.from(line, (i) => Math.floor(i / w))
    const wide = Math.max(4, x1 - x0 - 3)
    const high = Math.max(4, y1 - y0 - 3)
    const cx = (w - 1) / 2
    const cy = (h - 1) / 2
    // Where most of the ink lies: another start, if a crack makes the piece too wide or high
    const sx = [...px].sort((a, b) => a - b)
    const sy = [...py].sort((a, b) => a - b)
    const at = (list, part) => list[Math.floor((list.length - 1) * part)]
    const starts = [[0, 0, 0, 0, 0, 0]]
    for (const cutoff of [0.06, 0.12]) {
      const [l, r, t, b] = [at(sx, cutoff), at(sx, 1 - cutoff), at(sy, cutoff), at(sy, 1 - cutoff)]
      if (r - l < 4 || b - t < 4) continue
      const more = Math.log(((r - l) * (1 + cutoff)) / wide)
      const taller = Math.log(((b - t) * (1 + cutoff)) / high)
      if (more < -0.15 || taller < -0.15) starts.push([0, 0, Math.min(0, more), Math.min(0, taller), (l + r) / 2 - cx, (t + b) / 2 - cy])
    }
    const long = Math.hypot(wide, high)
    const soft = 0.035 * long + 1.2
    const k = 1 / (2 * soft * soft)

    // q: tilt, lean, wider, higher, right, down
    const score = (letter, q, from) => {
      const [tilt, lean, more, taller, right, down] = q
      const { xs, ys, field } = letter
      const c = Math.cos(tilt)
      const s = Math.sin(tilt)
      const a = wide * Math.exp(more)
      const b = high * Math.exp(taller)
      let there = 0
      for (let i = 0; i < xs.length; i++) {
        const y = ys[i] * b
        const x = xs[i] * a + lean * y
        const u = Math.round(x * c - y * s + cx + right)
        const v = Math.round(x * s + y * c + cy + down)
        const d = u < 0 || v < 0 || u >= w || v >= h ? 4 * soft : far[v * w + u]
        there += Math.exp(-d * d * k)
      }
      let back = 0
      let all = 0
      for (let i = 0; i < px.length; i++) {
        const dx = px[i] - cx - right
        const dy = py[i] - cy - down
        const y = -dx * s + dy * c
        const x = dx * c + dy * s - lean * y
        const m = x / a
        const n = y / b
        if (m < -ROOM || m > ROOM || n < -ROOM || n > ROOM) {
          all += ASIDE
          continue
        }
        all++
        const d = field[Math.floor(((n + REACH) / (2 * REACH)) * GRID) * GRID + Math.floor(((m + REACH) / (2 * REACH)) * GRID)] * long
        back += Math.exp(-d * d * k)
      }
      there /= xs.length
      back /= all
      return (
        (2 * there * back) / (there + back + 1e-6) -
        0.12 * Math.abs(tilt) - 0.08 * Math.abs(lean) - 0.05 * (Math.abs(more - from[2]) + Math.abs(taller - from[3]))
      )
    }

    const spread = [0.12, 0.15, 0.1, 0.1, 0.06 * wide, 0.06 * high]
    const climb = (one, from, to) => {
      const roll = dice(7 + from)
      for (let i = from; i < to; i++) {
        const less = 1.6 * 0.984 ** i
        const q = one.q.map((v, j) => v + roll() * spread[j] * less)
        const got = score(one.letter, q, one.from)
        if (got > one.got) {
          one.got = got
          one.q = q
        }
      }
    }

    // All letters a little, the promising ones more, the last few well
    let left = []
    for (const letter of only ? letters.filter(({ name }) => only.has(name)) : letters) {
      let first = null
      for (const from of starts) {
        const stretch = Math.abs(Math.log(wide / high / letter.shape) + from[2] - from[3])
        if (stretch > 0.75) continue
        const got = score(letter, from, from)
        const less = 0.06 * Math.max(0, stretch - 0.25)
        if (!first || got - less > first.got - first.less) first = { letter, q: from, from, got, less }
      }
      if (first) left.push(first)
    }
    const best = (n) => {
      left.sort((a, b) => b.got - b.less - a.got + a.less)
      left = left.slice(0, n)
    }
    const [few, some, last] = only ? [12, 30, 65] : [18, 55, 120]
    best(36)
    left.forEach((one) => climb(one, 0, few))
    best(only ? 6 : 12)
    left.forEach((one) => climb(one, few, some))
    best(only ? 4 : 6)
    left.forEach((one) => climb(one, some, last))
    best(6)
    const seen = new Set()
    return left
      .map(({ letter, got, less, q }) => {
        const a = (wide * Math.exp(q[2])) / 2
        const b = (high * Math.exp(q[3])) / 2
        const x = x0 - pad + cx + q[4]
        const y = y0 - pad + cy + q[5]
        return { name: letter.name, fit: got - less, box: [x - a, y - b, x + a, y + b] }
      })
      .filter(({ name }) => !seen.has(name) && seen.add(name))
  }
}
