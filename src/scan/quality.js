// How good a view of the camera is for reading, told before the picture is taken

/**
 * light: how bright the view is, 0 to 255. blur: 0 sharp to 1 smeared.
 * Blur is judged by blurring the view a little more: a sharp one loses much by it, a smeared one
 * hardly anything (after Crété-Roffet). So it holds for pale and for deep carving alike.
 */
export function judge({ width, height, data }) {
  const grey = new Float32Array(width * height)
  let light = 0
  for (let i = 0; i < grey.length; i++) light += grey[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]
  light /= grey.length

  const REACH = 4
  const smeared = (step, x0, y0, x1, y1) => {
    let whole = 0
    let lost = 0
    // The middle of the nine points around p, along one direction
    const mean = (p) => {
      let sum = 0
      for (let k = -REACH; k <= REACH; k++) sum += grey[p + k * step]
      return sum / (2 * REACH + 1)
    }
    for (let y = y0; y < y1; y += 2)
      for (let x = x0; x < x1; x += 2) {
        const p = y * width + x
        const own = Math.abs(grey[p] - grey[p - step])
        const after = Math.abs(mean(p) - mean(p - step))
        whole += own
        lost += Math.max(0, own - after)
      }
    return whole ? 1 - lost / whole : 1
  }
  const edge = REACH + 2
  const blur = Math.max(
    smeared(1, edge, edge, width - edge, height - edge),
    smeared(width, edge, edge, width - edge, height - edge),
  )
  return { light, blur }
}

// Measured on five photographs of inscriptions made darker, smeared and smaller step by step:
// past these the reading grew clearly worse
const DARK = 35
const BRIGHT = 238
const SMEARED = 0.72
/** Letters lower than this, in points of the picture that is read, are too small */
export const SMALL = 28

/** 'dark', 'bright', 'blurred' or 'good' */
export function verdict({ light, blur }) {
  if (light < DARK) return 'dark'
  if (light > BRIGHT) return 'bright'
  return blur > SMEARED ? 'blurred' : 'good'
}

let canvas = null
/** Judges the middle of a part of a video or picture, at the size it will be read in (`side`) */
export function look(source, [x, y, w, h], side) {
  const scale = Math.min(1, side / Math.max(w, h))
  const width = Math.round(Math.min(420, w * scale))
  const height = Math.round(Math.min(280, h * scale))
  if (width < 40 || height < 40) return 'good'
  canvas ??= document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d', { willReadFrequently: true })
  const across = width / scale
  const down = height / scale
  pen.drawImage(source, x + (w - across) / 2, y + (h - down) / 2, across, down, 0, 0, width, height)
  return verdict(judge(pen.getImageData(0, 0, width, height)))
}
