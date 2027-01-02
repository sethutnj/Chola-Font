// The search on the map by king and by time
import { kingOf } from './kin.js'
import { sound } from './towns.js'

// As their names are written in English, for those who type so
const ENGLISH = {
  'முதலாம் இராசராசன்': 'Rajaraja Chola I|Raja Raja Cholan',
  'இரண்டாம் இராசராசன்': 'Rajaraja Chola II|Raja Raja Cholan',
  'முதலாம் இராசேந்திரன்': 'Rajendra Chola I|Rajendran|Rajendra Cholan',
  'மூன்றாம் குலோத்துங்கன்': 'Kulottunga Chola III|Kulothunga Cholan',
  கரிகாலன்: 'Karikala Chola|Karikala Cholan|Karikal',
  நெடுஞ்செழியன்: 'Nedunchezhiyan|Nedunjeliyan',
  'முதலாம் சடையவர்மன் சுந்தர பாண்டியன்': 'Jatavarman Sundara Pandyan|Sundara Pandya|Sadayavarman',
  'சேரன் செங்குட்டுவன்': 'Cheran Senguttuvan|Chenkuttuvan',
  'முதலாம் நரசிம்மவர்மன்': 'Narasimhavarman I|Mamallan|மாமல்லன்',
  இராசசிம்மன்: 'Rajasimha Pallava|Rajasimhan|Narasimhavarman II|இரண்டாம் நரசிம்மவர்மன்',
}
const FAMILY = { chola: 'சோழன்|சோழர்|Chola|Cholas|Cholan', pandya: 'பாண்டியன்|பாண்டியர்|Pandya|Pandyas|Pandyan', pallava: 'பல்லவன்|பல்லவர்|Pallava|Pallavas|Pallavan', chera: 'சேரன்|சேரர்|Chera|Cheras|Cheran' }

const CENTURIES = [[7, 'ஏழாம்'], [8, 'எட்டாம்'], [9, 'ஒன்பதாம்'], [10, 'பத்தாம்'], [11, 'பதினொன்றாம்'], [11, 'பதினோராம்'], [12, 'பன்னிரண்டாம்'], [13, 'பதிமூன்றாம்'], [14, 'பதினான்காம்']]

/** The years meant by 1015, பொ.ஆ. 1015, 1010 – 1020, 11 ஆம் நூற்றாண்டு or 11th century, as [first, last]. Null if it is no time */
export function whenOf(typed = '') {
  const text = typed
    .normalize('NFC')
    .toLowerCase()
    .replace(/[௦-௯]/g, (c) => c.codePointAt(0) - 0x0be6)
    .trim()
  // Before the common era, and the Saka years, are counted otherwise
  if (/(?:^|[\s.])மு(?:[\s.]|$)|சக|bc|saka/.test(text)) return null
  const century = text.match(/^(?:\D*\s)?(\d{1,2})\s*[-–]?\s*(?:ஆம்|ம்|ஆவது|வது|th|st|nd|rd)?\s*(?:நூ|cent)/)?.[1] ?? (/நூ/.test(text) && CENTURIES.find(([, word]) => text.startsWith(word))?.[0])
  if (century) return [century * 100 - 99, century * 100]
  const years = text.replace(/பொ\.?\s*ஆ\.?|கி\.?\s*பி\.?|\b(ad|ce)\b|சுமார்|ஆண்டு|year|\b(c|ca|circa)\b\.?/g, ' ').trim()
  const [, first, last] = years.match(/^(\d{3,4})(?:\s*(?:-|–|—|to|முதல்)\s*(\d{3,4})(?:\s*வரை)?)?$/) ?? []
  if (!first) return null
  return [Number(first), Number(last ?? first)].sort((a, b) => a - b)
}

// How many years lie between two times; 0 where they meet
const between = ([a, b], [c, d]) => Math.max(0, c - b, a - d)
// A single year is seldom met by an inscription: those near it are of use too
const NEAR = 25

/**
 * { kings, stones } for what is typed, the best first. kings: those on the map, as kings.js has them; reigns: Map(name → his inscriptions).
 * A king whose name it is comes with his inscriptions; a time brings who ruled then, and the inscriptions of then
 */
export function findPast(text, places, kings, reigns) {
  const own = (king) => reigns.get(king.name) ?? []
  const when = whenOf(text)
  if (when) {
    const far = (p) => {
      const time = whenOf(p.more?.year)
      return time ? between(when, time) : Infinity
    }
    return {
      kings: kings.filter(({ sub }) => {
        const [, a, b] = sub.match(/(\d{3,4})(?: – (\d{3,4}))?/) ?? []
        return a && between(when, [Number(a), Number(b ?? a)]) === 0
      }),
      stones: places
        .map((p) => [far(p), p])
        .filter(([n]) => n <= (when[0] === when[1] ? NEAR : 0))
        .sort((a, b) => a[0] - b[0])
        .map(([, p]) => p),
    }
  }
  const typed = sound(text)
  if (typed.length < 3) return { kings: [], stones: [] }
  const exact = kingOf({ king: text })
  const sure = (king) => {
    const names = [king.name, ...(ENGLISH[king.name]?.split('|') ?? []), ...own(king).map((p) => p.more.king)]
    if (king.line === 'chola') names.push(king.name.replace(/ன்$/, ' சோழன்'))
    if (king.name === exact || names.some((name) => [name, ...name.split(/\s+/)].some((part) => sound(part).startsWith(typed)))) return 3
    if (names.some((name) => sound(name).includes(typed))) return 2
    // His family, or the age of the Sangam
    return (FAMILY[king.line] ?? '').split('|').some((name) => sound(name).startsWith(typed)) || (/சங்க/.test(king.sub) && 'sankakalam'.startsWith(typed)) ? 1 : 0
  }
  const found = kings.map((king) => [sure(king), king]).filter(([n]) => n)
  const best = Math.max(0, ...found.map(([n]) => n))
  const those = found
    // Once his own name is there, the others of his family are not meant
    .filter(([n]) => n > 1 || best === 1)
    .sort((a, b) => b[0] - a[0] || own(b[1]).length - own(a[1]).length)
    .map(([, king]) => king)
  return { kings: those, stones: those.flatMap(own) }
}
