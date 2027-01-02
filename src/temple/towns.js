import { apart } from './near.js'
import { readCode } from './number.js'

// Towns, villages and temples of Tamil Nadu and near it, from Wikidata (CC0). They come with the site, only once
// somebody searches, and what is typed goes nowhere.
let loading
const load = () => {
  loading ??= import('./towns.json').then(({ default: all }) =>
    all.map(([name, other, lat, lon, known, town]) => ({
      name,
      at: [lat, lon],
      known,
      town: Boolean(town),
      close: town ? (known > 38 ? 11.5 : 12) : 17,
      keys: [...new Set([name, ...other.split('|')].map(sound))].filter(Boolean),
    })),
  )
  loading.catch(() => (loading = undefined))
  return loading
}

const LETTERS = {
  க: 'k', ங: 'n', ச: 's', ஞ: 'n', ட: 't', ண: 'n', த: 't', ந: 'n', ப: 'p', ம: 'm', ய: 'i', ர: 'r', ல: 'l', வ: 'v',
  ழ: 'l', ள: 'l', ற: 'r', ன: 'n', ஜ: 's', ஷ: 's', ஸ: 's', ஶ: 's', ஹ: '',
  அ: 'a', ஆ: 'a', இ: 'i', ஈ: 'i', உ: 'u', ஊ: 'u', எ: 'e', ஏ: 'e', ஐ: 'ai', ஒ: 'o', ஓ: 'o', ஔ: 'au',
}
const SIGNS = { 'ா': 'a', 'ி': 'i', 'ீ': 'i', 'ு': 'u', 'ூ': 'u', 'ெ': 'e', 'ே': 'e', 'ை': 'ai', 'ொ': 'o', 'ோ': 'o', 'ௌ': 'au', '்': '' }

/** How a name sounds, much the same from கும்பகோணம், Kumbakonam or Kumbhakonam */
export function sound(text) {
  const own = text.normalize('NFC').replace(/[\u0b95-\u0bb9][\u0bbe-\u0bcd]?/g, ([letter, sign]) => (LETTERS[letter] ?? '') + (sign ? (SIGNS[sign] ?? '') : 'a'))
  return [...own.normalize('NFD').toLowerCase()]
    .map((c) => LETTERS[c] ?? c)
    .join('')
    .replace(/[^a-z]/g, '')
    .replace(/zh/g, 'l')
    .replace(/ee/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/h/g, '')
    .replace(/ck/g, 'k')
    .replace(/[cjz]/g, 's')
    .replace(/[gq]/g, 'k')
    .replace(/d/g, 't')
    .replace(/[bf]/g, 'p')
    .replace(/w/g, 'v')
    .replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1')
    // இராமேஸ்வரம் is also written ராமேஸ்வரம், and இலங்கை லங்கை
    .replace(/^i(?=[rl][aeiou])/, '')
}

// How many letters must change for `typed` to begin `name`; past `most` it does not matter how many
function slips(typed, name, most) {
  let row = Array.from({ length: name.length + 1 }, (_, i) => i)
  for (let i = 1; i <= typed.length; i++) {
    const next = [i]
    for (let j = 1; j <= name.length; j++) {
      next[j] = Math.min(row[j - 1] + (typed[i - 1] !== name[j - 1]), row[j] + 1, next[j - 1] + 1)
    }
    if (Math.min(...next) > most) return most + 1
    row = next
  }
  return Math.min(...row)
}

/** The best matches for what is typed: the marked inscriptions first, then the better known places */
export async function findTowns(text, places, many = 6) {
  const no = readCode(text)
  if (no) return places.filter((p) => p.no === no).map((p) => ({ id: p.id, name: p.name, at: p.at, close: 19 }))
  const typed = sound(text)
  // One sound from many letters is no name
  if (!typed || (typed.length < 2 && text.trim().length > 3)) return []
  const all = await load()
  const mine = places
    .map((p) => ({ id: p.id, name: p.name, at: p.at, close: 19, known: 200, keys: [sound(p.name)] }))
    .filter((p) => typed.length > 1 && p.keys[0].includes(typed))
  const worth = (p) => {
    if (p.keys.includes(typed)) return 1000 + p.known
    if (p.keys.some((k) => k.startsWith(typed))) return 300 + p.known + (p.town ? 60 : 0)
    return typed.length > 2 && p.keys.some((k) => k.includes(typed)) ? p.known : 0
  }
  let found = all.map((p) => [worth(p), p]).filter(([w]) => w)
  if (!found.length && !mine.length && typed.length > 4) {
    const most = typed.length > 7 ? 2 : 1
    found = all
      .map((p) => [Math.min(...p.keys.map((k) => slips(typed, k.slice(0, typed.length + most), most))), p])
      .filter(([n]) => n <= most)
      .map(([n, p]) => [500 - n * 200 + p.known, p])
  }
  found.sort((a, b) => b[0] - a[0])
  // Many villages share a name: each is told by the known town beside it
  const towns = all.filter((p) => p.town && p.known >= 20)
  const beside = (p) => {
    const [first] = towns.filter((t) => t !== p && t.name !== p.name).sort((a, b) => apart(a.at, p.at) - apart(b.at, p.at))
    return p.known < 20 || !p.town ? first?.name : undefined
  }
  return [...mine, ...found.map(([, p]) => p)].slice(0, many).map((p) => ({ ...p, beside: p.id ? undefined : beside(p) }))
}
