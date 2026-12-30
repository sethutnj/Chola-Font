/* The letters taught on the learn page and asked on the practice page */
export const VOWELS = [...'அஆஇஈஉஊஎஏஐஒஓஔ']
export const CONSONANTS = [...'கஙசஞடணதநபமயரலவழளறன']
export const GRANTHA = [...'ஜஶஷஸஹ', 'க்ஷ', 'ஸ்ரீ']
// The dot first, then the plain letter, then the vowel signs in order
export const SIGNS = ['\u0bcd', '', '\u0bbe', '\u0bbf', '\u0bc0', '\u0bc1', '\u0bc2', '\u0bc6', '\u0bc7', '\u0bc8', '\u0bca', '\u0bcb', '\u0bcc']

/** Consonants that have a row of their own */
export const ROWS = [...CONSONANTS, ...'ஜஶஷஸஹ']
export const rowOf = (letter) => SIGNS.map((sign) => letter + sign)

/** Broad in either script, so it is written a little smaller */
export const isWide = (letter) => /[\u0bca-\u0bcc]|க்ஷ/.test(letter)

/* As on the stones, some letters of today share one shape: short and long e and o, and in the
   font also டு டூ, மு மூ, ரு ரூ, ளு ளூ and ங ஙு ஙூ. Nobody can tell them apart by looking,
   so only one of them is asked and offered. */
const SAME = { ஏ: 'எ', ஓ: 'ஒ', '\u0bc7': '\u0bc6', '\u0bcb': '\u0bca' }
const shapeOf = (letter) =>
  letter
    .replace(/[ஏஓ\u0bc7\u0bcb]/g, (part) => SAME[part])
    .replace(/([டமரள])\u0bc2/g, '$1\u0bc1')
    .replace(/ங[\u0bc1\u0bc2]/g, 'ங')

const ALL = [...new Map([...VOWELS, ...ROWS.flatMap(rowOf), 'க்ஷ', 'ஸ்ரீ'].map((letter) => [shapeOf(letter), letter]).reverse()).values()]

function shuffle(list) {
  const mixed = [...list]
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[mixed[i], mixed[j]] = [mixed[j], mixed[i]]
  }
  return mixed
}

/** `count` different letters, each with three to choose from: itself, a near one and any other */
export function newQuestions(count) {
  return shuffle(ALL).slice(0, count).map((letter) => {
    const near = shuffle(ALL.filter((other) => other !== letter && other[0] === letter[0]))
    const rest = shuffle(ALL.filter((other) => other !== letter && other[0] !== letter[0]))
    return { letter, choices: shuffle([letter, ...near.slice(0, 1), ...rest].slice(0, 3)) }
  })
}
