import inscriptions from './inscriptions.json?url'
import { names } from './model.json'
import scales from './rows.json'
import strokes from './strokes.json'
import weights from '../assets/rows.bin?url'
import { makeFitter } from './fit.js'
import { makeJudge, makeLooker, makeOrder } from './rows.js'

// One of several that share the work of reading a carved stone
const got = async (url, as) => {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error('not loaded')
  return answer[as]()
}
const tools = Promise.all([got(weights, 'arrayBuffer'), got(inscriptions, 'json')]).then(([bytes, { texts }]) => ({
  judge: makeJudge(scales, names, new Int8Array(bytes)),
  fitter: makeFitter(strokes),
  order: makeOrder(texts),
}))
// A failure is told with the next question
tools.catch(() => {})

let looker = null
const answer = async (port, { id, picture, what, n }) => {
  try {
    const ready = await tools
    if (picture) looker = makeLooker(picture, ready)
    else port.postMessage({ id, answer: looker[what](n) })
  } catch {
    port.postMessage({ id, failed: true })
  }
}

// The page hands over the line to the reader it helps
self.onmessage = ({ ports: [port] }) => {
  port.onmessage = ({ data }) => answer(port, data)
}
