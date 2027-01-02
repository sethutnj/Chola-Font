// Which of the kings on the map an inscription is of, from the king's name as somebody typed it
import { bigYear } from '../details.js'

// The name on the map, which one of that name he is (0: there is only one), and how his name may be written, after spell()
const RULERS = [
  ['முதலாம் இராசராசன்', 1, /^(ராசராச(?!ே)|rajaraja)/],
  ['இரண்டாம் இராசராசன்', 2, /^(ராசராச(?!ே)|rajaraja)/],
  ['முதலாம் இராசேந்திரன்', 1, /^(ராசேந்திர|rajendra)/],
  ['மூன்றாம் குலோத்துங்கன்', 3, /^(குலோத்துங்க|kulott?h?unga)/],
  ['கரிகாலன்', 0, /^(கரிகால|கரிகாற்|karikal)/, /ஆதித்த|aditya|aditha/],
  ['நெடுஞ்செழியன்', 0, /^(நெடுஞ்செழிய|nedun[cj]h?ezh?iyan)/],
  ['முதலாம் சடையவர்மன் சுந்தர பாண்டியன்', 1, /^(சுந்தரபாண்டிய|சுந்தர$|sundara)/, /மாறவர்ம|maravarman/],
  ['சேரன் செங்குட்டுவன்', 0, /^(செங்குட்டுவ|senguttuvan)/],
  ['முதலாம் நரசிம்மவர்மன்', 1, /^(நரசிம்ம|நரசிங்க|மாமல்ல|narasimha|mamalla)/],
  ['இராசசிம்மன்', 0, /^(ராசசிம்ம|ராசசிங்க|rajasimha)/],
  // Another name of the same king
  ['இராசசிம்மன்', 2, /^(நரசிம்ம|நரசிங்க|narasimha)/],
]
export const KING_NAMES = [...new Set(RULERS.map(([name]) => name))]
export const DYNASTIES = ['சோழர்', 'பாண்டியர்', 'பல்லவர்', 'சேரர்']

const COUNTS = [/^(முதலாம்|முதல்|1|i|1st|first)$/, /^(இரண்டாம்|2|ii|2nd|second)$/, /^(மூன்றாம்|3|iii|3rd|third)$/, /^(நான்காம்|ஐந்தாம்|[4-9]|iv|v|vi)$/]

// ஜ and ச, இரா and ரா are the same name
const spell = (word) => word.replace(/ஜ/g, 'ச').replace(/^இ(?=ரா)/, '')

/** The name of the king on the map, or null: another king, or none told. With no number, it is the first of the name */
export function kingOf({ king = '' } = {}) {
  const text = king.normalize('NFC').toLowerCase()
  const words = text.split(/[\s.,()–-]+/).filter(Boolean).map(spell)
  const told = COUNTS.findIndex((count) => words.some((word) => count.test(word))) + 1
  const found = RULERS.find(
    ([, which, name, other]) => words.some((word, i) => name.test(word) || name.test(word + (words[i + 1] ?? ''))) && !other?.test(text) && (!which || which === (told || 1)),
  )
  return found?.[0] ?? null
}

const FAMILIES = [
  ['chola', /சோழ|chola|cola/i],
  ['pandya', /பாண்டி|pandya/i],
  ['pallava', /பல்லவ|pallava/i],
  ['chera', /சேர|chera/i],
]
const familyOf = ({ dynasty = '', king = '' }) =>
  (FAMILIES.find(([, name]) => name.test(dynasty)) ?? (!dynasty.trim() && FAMILIES.find(([, name]) => name.test(king))) ?? [])[0] ?? 'other'

// The same for முதலாம் பராந்தகன், பராந்தக சோழன் and the like; empty where no king is told
function sameKing(king) {
  if (/தெரிய|இல்லை|unknown/i.test(king)) return ''
  const words = king.normalize('NFC').toLowerCase().split(/[\s.,()–-]+/).filter(Boolean).map(spell)
  const which = COUNTS.findIndex((count) => words.some((word) => count.test(word))) + 1 || 1
  // From the fourth on they are told by the word itself
  const late = which === 4 ? words.find((word) => COUNTS[3].test(word)) : which
  const own = words.filter((word) => !COUNTS.some((count) => count.test(word)) && !/^(ஸ்ரீ|தேவர்?|சோழ(ன்|ர்)?|பாண்டிய(ன்|ர்)?|பல்லவ(ன்|ர்)?|chola|pandya|pallava)$/.test(word))
  const name = (own.length ? own : words).map((word) => word.replace(/(ன்|ர்)$/, '').replace(/(சோழ|பாண்டிய|பல்லவ)$/, '') || word).join('')
  return /[\p{L}]/u.test(name) ? `${late} ${name}` : ''
}

/**
 * The inscriptions of each king, by his name: { all: Map(name → places), more: the kings who are not on the map by themselves }.
 * Each of `more` is { name, line, dynasty, years, at }: his family, the years of his inscriptions and the place of the first one
 */
export function reignsOf(places) {
  const all = new Map(KING_NAMES.map((name) => [name, []]))
  const others = new Map()
  for (const place of places) {
    const known = kingOf(place.more)
    if (known) {
      all.get(known).push(place)
      continue
    }
    const key = sameKing(place.more?.king ?? '')
    if (key) others.set(key, [...(others.get(key) ?? []), place])
  }
  const more = [...others.values()].map((own) => {
    const names = own.map((p) => p.more.king.trim())
    // The fullest way he was written: with his number
    const name = names.find((one) => one.split(/\s+/).some((word) => COUNTS.some((count) => count.test(word.toLowerCase())))) ?? names[0]
    all.set(name, own)
    const years = own.map((p) => bigYear(p.more)).filter(Boolean)
    return {
      name,
      line: familyOf(own.find((p) => p.more.dynasty?.trim())?.more ?? own[0].more),
      dynasty: own.find((p) => p.more.dynasty?.trim())?.more.dynasty.trim() ?? '',
      years: [...new Set([Math.min(...years), Math.max(...years)])].filter(Number.isFinite).join(' – '),
      at: own.find((p) => p.at)?.at ?? null,
    }
  })
  return { all, more }
}
