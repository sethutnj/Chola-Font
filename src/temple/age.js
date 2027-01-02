// The inscriptions by their time: what the slider over their list shows, and which are of the chosen years
import { whenOf } from './past.js'

export const STEP = 10
// From the Pallavas to the last Cholas and the Pandyas; further where an inscription is of another time
const FIRST = 600
const LAST = 1300

const timed = (places) => places.map((p) => whenOf(p.more?.year)).filter(Boolean)
const middle = ([a, b]) => (a + b) / 2

/** { from, to, centuries: [{ c, many }], hill: [[year, 0…1]] }. Null while fewer than two have a year: there is nothing to choose among */
export function agesOf(places) {
  const times = timed(places)
  if (times.length < 2) return null
  const mids = times.map(middle)
  const from = Math.min(FIRST, ...mids.map((y) => Math.ceil(y / 100) * 100 - 100))
  const to = Math.max(LAST, ...mids.map((y) => Math.ceil(y / 100) * 100))
  const centuries = Array.from({ length: (to - from) / 100 }, (_, i) => {
    const c = from / 100 + i + 1
    return { c, many: mids.filter((y) => Math.ceil(y / 100) === c).length }
  })
  const hill = Array.from({ length: (to - from) / STEP + 1 }, (_, i) => {
    const year = from + i * STEP
    return [year, mids.reduce((sum, y) => sum + Math.exp(-(((y - year) / 28) ** 2)), 0)]
  })
  const top = Math.max(...hill.map(([, n]) => n))
  return { from, to, centuries, hill: hill.map(([year, n]) => [year, n / top]) }
}

/** Those of the years [first, last]. One told only by its century is there when any of it is */
export const ofAge = (places, span) =>
  places.filter((p) => {
    const time = whenOf(p.more?.year)
    return time && time[0] <= span[1] && time[1] >= span[0]
  })
