import inscriptions from './inscriptions.json?url'
import model from './model.json'
import weights from '../assets/reader.bin?url'
import { makeFitter } from './fit.js'
import { makeReader } from './letters.js'
import { makeFinder, makeSpotter } from './lookup.js'
import { readPicture, toPicture } from './read.js'
import { makeOrder, readRows } from './rows.js'
import { isCarvedTamil, isTamil } from './script.js'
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

// The published inscriptions: which one a still picture shows, and how letters follow each other
let book = null
const texts = () => {
  book ??= fetch(inscriptions)
    .then((answer) => {
      if (!answer.ok) throw new Error('inscriptions not loaded')
      return answer.json()
    })
    .then(({ texts }) => ({ texts, find: makeFinder(texts), order: makeOrder(texts) }))
  // Tried afresh the next time
  book.catch(() => (book = null))
  return book
}
const published = async (lines) => {
  try {
    const passage = (await texts()).find(lines)
    return passage?.sure ? { no: passage.no, rows: passage.rows, score: passage.score } : null
  } catch {
    // Without them the reading itself still stands
    return null
  }
}

// Which of all the inscriptions this site keeps a picture shows, wherever it was taken
let spotter = null
const spotted = async (lines, saved) => {
  if (!saved.length) return null
  try {
    const key = JSON.stringify(saved)
    if (spotter?.key !== key) {
      const { texts: all, find } = await texts()
      spotter = { key, spot: makeSpotter(all, find, saved) }
    }
    return spotter.spot(lines)
  } catch {
    return null
  }
}

// Helpers share the slow work of reading a carved stone. The page starts them, as not every
// browser lets a worker start its own, and hands over a line to each
let helpers = []
let asked = 0
const settle = (helper, { id, answer, failed }) => {
  const { done, fail } = helper.waiting.get(id) ?? {}
  helper.waiting.delete(id)
  if (failed) fail?.(new Error('helper failed'))
  else done?.(answer)
}
const meet = (ports) => {
  helpers = ports.map((port) => {
    const helper = { port, waiting: new Map() }
    port.onmessage = ({ data }) => settle(helper, data)
    return helper
  })
}
const lose = () => {
  const gone = helpers
  helpers = []
  for (const helper of gone) for (const id of [...helper.waiting.keys()]) settle(helper, { id, failed: true })
}
const askHelpers = (picture) => {
  if (!helpers.length) throw new Error('no helpers')
  for (const { port } of helpers) port.postMessage({ picture })
  // Whoever has looked at a size already goes on with it; a new one goes to the least busy
  const whose = new Map()
  return (what, n) =>
    new Promise((done, fail) => {
      if (!whose.has(n)) whose.set(n, [...helpers].sort((a, b) => a.waiting.size - b.waiting.size)[0])
      const helper = whose.get(n)
      if (!helper) return fail(new Error('no helpers'))
      const id = ++asked
      helper.waiting.set(id, { done, fail })
      helper.port.postMessage({ id, what, n })
    })
}

// How high the letters stand that were read surely
const height = (lines) => {
  const all = lines.flat().filter(({ options }) => options[0].share > 0.5).map(({ box }) => box[3] - box[1])
  return all.length > 2 ? all.sort((a, b) => a - b)[all.length >> 1] : 0
}

// Not quite like stone to the first look, but so near that the letters may decide
const DOUBT = -0.5

// A still picture of carved stone, read with care: { lines, plain, tamil }
const readStone = async (picture, reader, quick) => {
  try {
    const { order } = await texts()
    const got = await readRows(picture, { ask: askHelpers(picture), order, tall: height(quick.lines) })
    if (got.lines.length) return { ...got, tamil: isCarvedTamil(got.plain) }
  } catch {
    // Without the helpers the older way still reads
  }
  const { lines } = readPicture(picture, reader, await matching())
  return { lines, plain: lines, tamil: isTamil(lines) }
}

// Which of the inscriptions at one place these letters belong to.
// which: its id; null when they do not tell; false when the book knows them as another one.
// fits: whether they belong to any of these at all; null when too few were read to say.
const NEAR_LEAD = 5
const NEAR_EACH = 0.2
const ENOUGH = 15
const choose = (lines, near, passage) => {
  if (!near.length) return { which: null, fits: null }
  const got = makeFinder(near.map(({ id, text }) => ({ no: id, lines: text.split('\n').map((words, i) => [i, words]) })))(lines)
  if (passage && (got?.score ?? 0) < passage.score * 0.6) return { which: false, fits: false }
  const like = (got?.each ?? 0) >= NEAR_EACH
  return {
    which: near.length > 1 && like && got.lead >= NEAR_LEAD ? got.no : null,
    fits: like || (lines.flat().length < ENOUGH ? null : false),
  }
}

self.onmessage = async ({ data: { id, image, careful, only, near, saved, lost }, ports }) => {
  if (ports.length) return meet(ports)
  if (lost) return lose()
  try {
    const reader = await ready
    const picture = toPicture(image)
    const nothing = (kind) => self.postMessage({ id, kind, boxes: [], lines: [], letters: [] })
    // Other pictures are not read at all
    const stone = only ? likeInscription(image, picture) : 0
    if (stone < DOUBT) return nothing('other')
    const quick = readPicture(picture, reader)
    const sure = !only || (stone >= 0 && isTamil(quick.lines))
    const slow = careful && !quick.clean
    if (!sure && !slow) return nothing(stone < 0 ? 'other' : 'unclear')
    const { lines, plain, tamil } = slow ? await readStone(picture, reader, quick) : { lines: quick.lines, plain: quick.lines }
    if (!sure && !tamil) return nothing(stone < 0 ? 'other' : 'unclear')
    // Looked up as it was read, not as letters usually go: that comes from the same book
    const passage = careful ? await published(plain) : null
    self.postMessage({
      id,
      width: image.width,
      height: image.height,
      boxes: lines.flat().map(({ box, options }) => ({ box, share: options[0].share })),
      lines: lines.map((line) => toToday(line)),
      ...choose(plain, near, passage),
      passage,
      spotted: careful ? await spotted(plain, saved) : null,
      // For the marking page: every letter with the others it might be
      letters: lines.flatMap((line, row) => line.map(({ box, options, dot, gap }) => ({ box, options, dot, gap, row }))),
    })
  } catch {
    self.postMessage({ id, failed: true })
  }
}
