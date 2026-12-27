import model from './model.json'
import weights from '../assets/reader.bin?url'
import { makeReader } from './letters.js'
import { readPicture, toPicture } from './read.js'
import { toToday } from './tamil.js'

// Reads away from the page, so the camera keeps moving while it thinks
const ready = fetch(weights)
  .then((answer) => {
    if (!answer.ok) throw new Error('reader not loaded')
    return answer.arrayBuffer()
  })
  .then((bytes) => makeReader({ ...model, weights: new Int8Array(bytes) }))

self.onmessage = async ({ data: { id, image } }) => {
  try {
    const reader = await ready
    const { lines } = readPicture(toPicture(image), reader)
    self.postMessage({
      id,
      width: image.width,
      height: image.height,
      boxes: lines.flat().map(({ box, options }) => ({ box, share: options[0].share })),
      lines: lines.map((line) => toToday(line)),
      // For the marking page: every letter with the others it might be
      letters: lines.flatMap((line, row) => line.map(({ box, options, dot, gap }) => ({ box, options, dot, gap, row }))),
    })
  } catch {
    self.postMessage({ id, failed: true })
  }
}
