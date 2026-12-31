const parts = window.Intl?.Segmenter && new Intl.Segmenter('ta', { granularity: 'grapheme' })
// Many names begin with these, so the letter after them tells more
const COMMON = /^(?:(?:தஞ்சாவூர்|கும்பகோணம்|திருவாரூர்|நாகப்பட்டினம்|சிதம்பரம்)\s+)?(?:அருள்மிகு\s*|ஸ்ரீ\s*|திரு(?=\S{2}))*/

/** The first letter of a name that tells it from the others */
export function firstLetter(name) {
  const word = name.replace(COMMON, '')
  const all = parts ? [...parts.segment(word)].map(({ segment }) => segment) : [...word]
  return all.find((letter) => /^[\u0B85-\u0BB9]/.test(letter) && !letter.endsWith('\u0BCD')) ?? all[0]
}
