import { shrink } from './letters.js'
import known from './stone.json'

// Is this a picture of an inscription at all? Judged from its colours, its roughness and the
// small patterns of light and dark in it, before any letter is read. The numbers in stone.json
// were learned from about 120 pictures of inscriptions and 1,000 of other things.

const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1)
const spread = (a) => {
  const m = mean(a)
  return Math.sqrt(mean(a.map((v) => (v - m) ** 2)))
}
const at = (sorted, part) => sorted[Math.min(sorted.length - 1, Math.floor(part * sorted.length))] ?? 0

// The mean of each colour over a grid of about n × n squares
function squares({ width, height, data }, n) {
  const step = Math.max(1, Math.floor(Math.min(width, height) / n))
  const skip = Math.max(1, step >> 2)
  const out = []
  for (let y = 0; y + step <= height; y += step) {
    for (let x = 0; x + step <= width; x += step) {
      let r = 0
      let g = 0
      let b = 0
      let k = 0
      for (let j = y; j < y + step; j += skip) {
        for (let i = x; i < x + step; i += skip) {
          const p = (j * width + i) * 4
          r += data[p]
          g += data[p + 1]
          b += data[p + 2]
          k++
        }
      }
      out.push([r / k, g / k, b / k])
    }
  }
  return out
}

// image: the canvas's colours; picture: the same as `toPicture` gives
function surface(image, picture) {
  const colours = squares(image, 24)
  const warm = colours.map(([r, , b]) => r - b)
  const green = colours.map(([r, g, b]) => g - (r + b) / 2)
  const light = colours.map(([r, g, b]) => (r + g + b) / 3)
  const strong = colours.map((c) => (Math.max(...c) - Math.min(...c)) / (Math.max(...c) + 8))

  // How rough each small patch is
  const small = shrink(picture, 480 / Math.min(picture.width, picture.height))
  const rough = []
  for (let y = 0; y + 8 <= small.height; y += 8) {
    for (let x = 0; x + 8 <= small.width; x += 8) {
      let s = 0
      let q = 0
      for (let j = y; j < y + 8; j++) {
        for (let i = x; i < x + 8; i++) {
          const v = small.data[j * small.width + i]
          s += v
          q += v * v
        }
      }
      rough.push(Math.sqrt(Math.max(0, q / 64 - (s / 64) ** 2)))
    }
  }
  const sorted = [...rough].sort((a, b) => a - b)

  return [
    mean(warm) / 50,
    spread(warm) / 30,
    spread(green) / 15,
    green.filter((v) => v > 12).length / green.length,
    warm.filter((v) => v < -12).length / warm.length,
    spread(light) / 50,
    mean(light) / 128,
    mean(strong) * 3,
    spread(strong) * 8,
    light.filter((v) => v > 238).length / light.length,
    light.filter((v) => v < 14).length / light.length,
    rough.filter((v) => v < 2.5).length / rough.length,
    Math.log(1 + at(sorted, 0.1)),
    Math.log(1 + at(sorted, 0.5)),
    Math.log(1 + at(sorted, 0.9)),
    Math.log((1 + at(sorted, 0.9)) / (1 + at(sorted, 0.1))),
  ]
}

// The 58 patterns of eight neighbours with at most two changes round the ring; all others share the last place
const PATTERN = new Uint8Array(256).fill(58)
for (let code = 0, n = 0; code < 256; code++) {
  const turned = ((code << 1) | (code >> 7)) & 255
  let changes = 0
  for (let bits = code ^ turned; bits; bits &= bits - 1) changes++
  if (changes <= 2) PATTERN[code] = n++
}
const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]
const SIZES = [480, 240, 120]

// How often each small pattern of light and dark comes, seen near and from farther away
function texture(picture) {
  const out = []
  for (const size of SIZES) {
    const { width, height, data } = shrink(picture, size / Math.min(picture.width, picture.height))
    const around = RING.map(([x, y]) => y * width + x)
    const many = new Float64Array(59)
    const ways = new Float64Array(8)
    let all = 0
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x
        let code = 0
        for (let k = 0; k < 8; k++) if (data[p + around[k]] > data[p] + 2) code |= 1 << k
        many[PATTERN[code]]++
        const gx = data[p + 1] - data[p - 1]
        const gy = data[p + width] - data[p - width]
        const slope = Math.hypot(gx, gy)
        ways[Math.floor(((Math.atan2(gy, gx) + Math.PI) / (2 * Math.PI)) * 7.999)] += slope
        all += slope
      }
    }
    const points = (width - 2) * (height - 2)
    for (const v of many) out.push(Math.sqrt(v / points))
    for (const v of ways) out.push(Math.sqrt(v / (all + 1)))
  }
  return out
}

// Above 0 it is more likely an inscription than not
export function likeInscription(image, picture) {
  const all = [...surface(image, picture), ...texture(picture)]
  return all.reduce((sum, v, i) => {
    const far = (v - known.usual[i]) / known.spread[i]
    return sum + Math.max(-4, Math.min(4, far)) * known.weight[i]
  }, known.start)
}
