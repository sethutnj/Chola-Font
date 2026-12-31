import { PIECES, shapes } from './tamil.js'

// Finds the published inscription a picture shows, even when many letters were misread:
// each line of the picture is laid against every published line, and lines that
// follow each other in the picture must follow each other in the book too.

const TRUST = 0.7 // how far the reader's own choice is believed
const SKIP = -2.2 // a letter missed, or one too many
const STEP = -2.5 // a line missed, or one too many
// What makes a find sure: its strength, its lead over any other place, and its strength for each letter
const STRONG = 25
const LEAD = 12
const EACH = 1

// texts: [{ no, lines: [[name, words]] }]
export function makeFinder(texts) {
  const ids = new Map()
  const letters = []
  const places = [] // where in its line each letter is written
  const lines = []
  texts.forEach((text, t) => {
    // An empty line between inscriptions keeps their lines apart
    lines.push({ from: letters.length, to: letters.length, t: -1 })
    text.lines.forEach(([, words], l) => {
      const from = letters.length
      let place = 0
      for (const word of words.split(' ')) {
        const row = word === '•' ? [] : shapes(word)
        row.forEach((name, i) => {
          if (!ids.has(name)) ids.set(name, ids.size)
          letters.push(ids.get(name))
          places.push(place + Math.floor((i * word.length) / row.length))
        })
        place += word.length + 1
      }
      lines.push({ from, to: letters.length, t, l })
    })
  })
  const often = new Float64Array(ids.size)
  for (const id of letters) often[id] += 1 / letters.length

  const gainsOf = (options) => {
    const gain = new Float32Array(ids.size).fill(1 - TRUST)
    for (const { name, share } of options) {
      const id = ids.get(name)
      if (id !== undefined) gain[id] += (TRUST * share) / Math.max(often[id], 0.002)
    }
    return gain.map((v) => Math.min(4, Math.log(v)))
  }

  // How well a row of read letters fits inside each published line, and where
  const lay = (row) => {
    const gains = row.map(gainsOf)
    const n = row.length
    const best = new Float32Array(lines.length)
    const spans = new Int32Array(lines.length * 2)
    const now = new Float32Array(n + 1)
    const start = new Int32Array(n + 1)
    lines.forEach(({ from, to }, k) => {
      now.fill(0)
      for (let i = from; i < to; i++) {
        const id = letters[i]
        let corner = 0
        let cornerStart = i
        for (let j = 1; j <= n; j++) {
          const above = now[j]
          const aboveStart = start[j]
          // Where the row's first letter would be, had it been read
          let score = corner + gains[j - 1][id]
          let origin = corner > 0 ? cornerStart : i - j + 1
          if (above + SKIP > score) {
            score = above + SKIP
            origin = aboveStart
          }
          if (now[j - 1] + SKIP > score) {
            score = now[j - 1] + SKIP
            origin = start[j - 1]
          }
          corner = above
          cornerStart = aboveStart
          now[j] = Math.max(0, score)
          start[j] = origin
          if (score > best[k]) {
            best[k] = score
            spans[k * 2] = origin
            spans[k * 2 + 1] = i + n - j
          }
        }
      }
      // A long line offers a chance fit in many places, so it has to fit better
      best[k] = Math.max(0, best[k] - Math.log(1 + n * (to - from)))
    })
    return { best, spans, n }
  }

  // found: the lines of `readPicture`.
  // Gives { no, sure, score, lead, each, rows: [{ line, words, from, to }] } or null
  return (found) => {
    const rows = found
      .map((line) =>
        line.flatMap(({ options }) => {
          const names = PIECES[options[0].name] ?? [options[0].name]
          return names.length === 1 ? [options] : names.map((name) => [{ name, share: options[0].share }])
        }),
      )
      .filter((row) => row.length > 2)
      .map(lay)
    if (!rows.length) return null

    let total = new Float32Array(lines.length)
    const back = rows.map(({ best }, r) => {
      const sum = new Float32Array(lines.length)
      const from = new Int8Array(lines.length).fill(-1)
      for (let k = 0; k < lines.length; k++) {
        let most = 0
        for (let d = 0; r && d < 4 && k - d >= 0 && lines[k - d].t === lines[k].t; d++) {
          const v = total[k - d] + (d === 1 ? 0 : d === 3 ? STEP * 2 : STEP)
          if (v > most) {
            most = v
            from[k] = d
          }
        }
        sum[k] = most + best[k]
      }
      total = sum
      return from
    })
    let top = 0
    for (let k = 1; k < total.length; k++) if (total[k] > total[top]) top = k
    const { t } = lines[top]
    if (t < 0 || !total[top]) return null
    // The best other place, away from this one
    let second = 0
    for (let k = 0; k < total.length; k++) {
      if (lines[k].t !== t || Math.abs(k - top) > rows.length + 3) second = Math.max(second, total[k])
    }

    const path = []
    for (let r = rows.length - 1, k = top; r >= 0; r--) {
      path.unshift({ k, from: rows[r].spans[k * 2], to: rows[r].spans[k * 2 + 1], fits: rows[r].best[k] > 0 })
      if (back[r][k] < 0) break
      k -= back[r][k]
    }
    const seen = new Map()
    for (const { k, from, to, fits } of path) {
      const line = lines[k]
      if (!fits || seen.has(k)) continue
      const [name, words] = texts[t].lines[line.l]
      // Whole words only: the picture's edge may cut through one
      const first = places[Math.max(line.from, from)]
      const last = places[Math.min(line.to - 1, to)]
      const end = words.indexOf(' ', last)
      seen.set(k, { line: name, words, from: words.lastIndexOf(' ', first) + 1, to: end < 0 ? words.length : end })
    }
    const score = total[top]
    const lead = score - second
    const each = score / rows.reduce((sum, { n }) => sum + n, 0)
    return { no: texts[t].no, sure: score >= STRONG && lead >= LEAD && each >= EACH, score, lead, each, rows: [...seen.values()] }
  }
}

// What names an inscription kept by this site. A picture of a whole wall brings many misread rows,
// so less is asked for each letter than of the book. Of 2,585 imitation readings of other
// published inscriptions, their own text taken out of the book, none passed.
const KEPT_STRONG = 40
const KEPT_LEAD = 18
const KEPT_EACH = 0.3
const SAME = 2.5 // for each letter: the book holds this very text

// saved: [{ id, text }]; texts, find: the book and its finder.
// Gives a function that takes the lines of `readPicture` to the id they belong to, or null
export function makeSpotter(texts, find, saved) {
  const kept = saved.filter(({ text }) => text.trim())
  if (!kept.length) return () => null
  // One that is in the book too must not have itself as its rival
  const twins = new Set()
  for (const { text } of kept) {
    const rows = text.split(/\s*\n\s*/).map((words) => words.split(' ').filter((w) => w && w !== '•').flatMap(shapes).slice(0, 60))
    const same = find(rows.map((row) => row.map((name) => ({ options: [{ name, share: 1 }] }))))
    if (same?.each >= SAME) twins.add(same.no)
  }
  // The rows of the stone are not known, so each text is one long line
  const among = makeFinder([
    ...texts.filter(({ no }) => !twins.has(no)),
    ...kept.map(({ id, text }) => ({ no: `kept ${id}`, lines: [['', text.trim().replace(/\s+/g, ' ')]] })),
  ])
  const ids = new Map(kept.map(({ id }) => [`kept ${id}`, id]))
  return (found) => {
    const got = among(found)
    return got && got.score >= KEPT_STRONG && got.lead >= KEPT_LEAD && got.each >= KEPT_EACH ? (ids.get(got.no) ?? null) : null
  }
}
