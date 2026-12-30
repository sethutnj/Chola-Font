import inscriptions from './inscriptions.json?url'
import model from './model.json'
import weights from '../assets/reader.bin?url'
import { makeFitter } from './fit.js'
import { makeReader } from './letters.js'
import { makeFinder } from './lookup.js'
import { readPicture, toPicture } from './read.js'
import { isTamil } from './script.js'
import { likeInscription } from './stone.js'
import { toToday } from './tamil.js'

// Reads away from the page, so the camera keeps moving while it thinks
const ready = fetch(weights)
  .then((answer) => {
    if (!answer.ok) throw new Error('reader not loaded')
    return answer.arrayBuffer()
  })
  .then((bytes) => makeReader({ ...model, weights: new Int8Array(bytes) }))

// The font's letters for matching, made ready when a still picture first needs them
let fitter = null
const matching = () => (fitter ??= import('./strokes.json').then((strokes) => makeFitter(strokes.default)))

// The published inscriptions, to know which one a still picture shows
let finder = null
const published = async (lines) => {
  try {
    finder ??= fetch(inscriptions)
      .then((answer) => {
        if (!answer.ok) throw new Error('inscriptions not loaded')
        return answer.json()
      })
      .then(({ texts }) => makeFinder(texts))
    const passage = (await finder)(lines)
    return passage?.sure ? { no: passage.no, rows: passage.rows, score: passage.score } : null
  } catch {
    // Without them the reading itself still stands
    finder = null
    return null
  }
}

// Of the inscriptions at one place, the one these letters belong to; null when they do not tell,
// false when they surely belong to another, which the book knows
const NEAR_LEAD = 5
const which = (lines, near, passage) => {
  if (!near.length) return null
  const got = makeFinder(near.map(({ id, text }) => ({ no: id, lines: text.split('\n').map((words, i) => [i, words]) })))(lines)
  if (passage && (got?.score ?? 0) < passage.score * 0.6) return false
  return near.length > 1 && got?.lead >= NEAR_LEAD ? got.no : null
}

self.onmessage = async ({ data: { id, image, careful, only, near } }) => {
  try {
    const reader = await ready
    const picture = toPicture(image)
    const nothing = (kind) => self.postMessage({ id, kind, boxes: [], lines: [], letters: [] })
    // Other pictures are not read at all
    if (only && likeInscription(image, picture) < 0) return nothing('other')
    const { lines, first = lines } = readPicture(picture, reader, careful ? await matching() : null)
    if (only && !isTamil(first)) return nothing('unclear')
    const passage = careful ? await published(lines) : null
    self.postMessage({
      id,
      width: image.width,
      height: image.height,
      boxes: lines.flat().map(({ box, options }) => ({ box, share: options[0].share })),
      lines: lines.map((line) => toToday(line)),
      which: which(lines, near, passage),
      passage,
      // For the marking page: every letter with the others it might be
      letters: lines.flatMap((line, row) => line.map(({ box, options, dot, gap }) => ({ box, options, dot, gap, row }))),
    })
  } catch {
    self.postMessage({ id, failed: true })
  }
}
