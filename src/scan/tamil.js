// From the shapes on the stone to today's Tamil.
// The stones leave out the dots, write short and long எ and ஒ alike, and draw ர like ா.
// Known words settle these; elsewhere the likelier letter is taken.

const SIGN = /[\u0bbe-\u0bc2\u0bc6-\u0bcc\u0bcd]/
const SAME = { மூ: 'மு', ளூ: 'ளு', டூ: 'டு', ரூ: 'ரு', ஙு: 'ங', ஙூ: 'ங', 'ா': 'ர', 'ே': 'ெ', ஏ: 'எ', ஓ: 'ஒ' }
// Shapes the font carves as one, in their pieces
export const PIECES = {
  றா: ['ற', 'ர'], னா: ['ன', 'ர'], யா: ['ய', 'ர'], பா: ['ப', 'ர'],
  லை: ['ை', 'ல'], ளை: ['ை', 'ள'], ணை: ['ை', 'ண'], னை: ['ை', 'ன'],
  'ட்டு': ['ட', 'டு'], 'ண்டு': ['ண', 'டு'], 'ன்றா': ['ன', 'ற', 'ர'],
}

// A word as the row of shapes a mason would carve
export function shapes(word) {
  const out = []
  for (let i = 0; i < word.length; i++) {
    if (word.startsWith('ஸ்ரீ', i)) {
      out.push('ஸ்ரீ')
      i += 3
      continue
    }
    const letter = word[i]
    const sign = SIGN.test(word[i + 1] ?? '') ? word[++i] : ''
    if (sign === '' || sign === '\u0bcd') out.push(SAME[letter] ?? letter)
    else if (sign === 'ா') out.push(letter, 'ர')
    else if (sign === 'ெ' || sign === 'ே') out.push('ெ', letter)
    else if (sign === 'ை') out.push('ை', letter)
    else if (sign === 'ொ' || sign === 'ோ') out.push('ெ', letter, 'ர')
    else if (sign === 'ௌ') out.push('ெ', letter, 'ள')
    else out.push(SAME[letter + sign] ?? letter + sign)
  }
  return out
}

const WORDS = `
ஸ்வஸ்தி ஸ்ரீ கோ கோப்பரகேசரி கோவிராஜகேசரி இராஜகேசரி பரகேசரி பன்மர் வன்மர் பன்மரான வர்மன் யாண்டு ஆண்டு ஆவது நாள் நாட்டு நாடு
ராஜராஜ ராஜராஜன் இராஜராஜ இராஜராஜன் சோழன் சோழ சோழர் சோழதேவர் ராஜேந்திர இராஜேந்திர ராஜேந்திரன் குலோத்துங்க விக்கிரம வீர ராஜாதிராஜ சுந்தர
உடையார் உடைய உடையான் உடையாருக்கு தேவர் தேவர்க்கு தேவருக்கு தேவன் தேவதானம் மகாதேவர் பரமேஸ்வரர் பெருமான் ஆழ்வார் நாயனார் ஈஸ்வரம் ஈஸ்வரர்
திரு திருமகள் திருமகள்போல பெருநிலச் செல்வியும் தனக்கேயுரிமை பூண்டமை மனக்கொளக் காந்தளூர்ச்சாலை கலமறுத்தருளி வேங்கைநாடும் கங்கபாடியும் நுளம்பபாடியும் தடிகைபாடியும் குடமலைநாடும் கொல்லமும் கலிங்கமும் எண்டிசை ஈழமண்டலமும் இரட்டபாடி தண்டாற்கொண்ட
கோயில் கோவில் பெரிய தஞ்சை தஞ்சாவூர் தஞ்சாவூர் ராஜராஜேஸ்வரம் ராஜராஜீஸ்வரமுடையார் ஸ்ரீராஜராஜ ஸ்ரீகோயில் ஸ்ரீவிமானம் ஸ்ரீகாரியம் விமானம் மண்டபம் திருக்கோயில் திருவிளக்கு விளக்கு நந்தாவிளக்கு திருநந்தாவிளக்கு திருவாராதனை திருவமுது அமுது
நாம் கொடுத்த கொடுத்தோம் கொடுத்தான் குடுத்த குடுத்தன அக்கன் நம்பெண்டுகள் கொடுத்தனவும் கல்லிலே வெட்டுக எழுந்தருளி எழுந்தருளுவித்த செய்த செய்து செய்வித்த வைத்த வைச்ச வைத்தான் எடுப்பித்த
பொன் கழஞ்சு காசு நெல் கலம் நாழி உழக்கு குறுணி தூணி பதக்கு வேலி நிலம் நீர் ஊர் ஊரார் சபை சபையார் சபையோம் மகாசபை பிரமதேயம் சதுர்வேதிமங்கலம் மங்கலம் வளநாடு வளநாட்டு கூற்றம் கூற்றத்து மண்டலம் மண்டலத்து
ஆடு பசு பால் நெய் எண்ணெய் பூ பழம் அரிசி சாவாமூவா பேராடு தொண்ணூற்றாறு சந்திராதித்தவல் பன்மாஹேஸ்வரர் ரக்ஷை இரக்ஷை பன்மாகேஸ்வர தர்மம் அறம் இது இவை இவர் இவன் அவன் எழுத்து எழுத்துரு கல்வெட்டு
மன்னன் அரசன் அரசர் மகன் மகள் மனைவி தேவியார் மாதேவி மாதேவியார் குந்தவை குந்தவையார் லோகமாதேவி சேனாபதி அதிகாரி மூவேந்தவேளான் வேளான் பிராமணர் வணிகர் தச்சன் பெருந்தச்சன் குஞ்சரமல்லன்
ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து நூறு ஆயிரம் இருபது முப்பது வணக்கம் தமிழ் தமிழர் வாழ்க மதில் இரவி பாளூர் அன்பு அம்மா அப்பா நன்றி அடிப்படையாகக் நல்வெற்றி
`.trim().split(/\s+/)
const KNOWN = [...new Set(WORDS)].map((word) => ({ word, row: shapes(word) })).filter(({ row }) => row.length > 2)

const CONSONANT = /^[\u0b95-\u0bb9]$/

// Letters without a known word around them
function plain(row) {
  let out = ''
  for (let i = 0; i < row.length; i++) {
    let { name, dot } = row[i]
    let front = ''
    if (name === 'ெ' || name === 'ை') {
      const next = row[i + 1]
      if (!next || !CONSONANT.test(next.name)) {
        out += name === 'ெ' ? 'எ' : 'ஐ'
        continue
      }
      front = name
      ;({ name, dot } = next)
      i++
    }
    if (dot && !front && CONSONANT.test(name)) {
      out += name + '\u0bcd'
      continue
    }
    // ர after a bare letter is nearly always its long sign
    const long = CONSONANT.test(name) && row[i + 1]?.name === 'ர' && !row[i + 1].dot && front !== 'ை'
    if (long) i++
    out += name + (front ? (long ? 'ொ' : front) : long ? 'ா' : '')
  }
  return out
}

// letters: [{ options: [{ name, share }], dot, gap }] of one line; gap: a space before it.
// Gives today's text and, for each stretch, whether it is a known word.
export function toToday(letters) {
  const row = letters.flatMap(({ options, dot, gap }, from) => {
    const names = PIECES[options[0].name] ?? [options[0].name]
    return names.map((name, i) => ({
      name, from, dot: dot && i === names.length - 1, gap: gap && i === 0,
      options: names.length === 1 ? options : [{ name, share: options[0].share }],
    }))
  })
  // The best cutting into known words and single letters
  const best = [{ score: 0 }]
  for (let i = 1; i <= row.length; i++) {
    best[i] = { score: best[i - 1].score, back: 1 }
    for (const known of KNOWN) {
      const n = known.row.length
      if (n > i) continue
      let wrong = 0
      let score = 0
      for (let j = 0; j < n && wrong * 5 <= n; j++) {
        const spot = row[i - n + j]
        if (j && spot.gap) wrong = n
        if (spot.name === known.row[j]) score += 1
        else if (spot.options.some((o) => o.name === known.row[j] && o.share > 0.03)) wrong++
        else wrong = n
      }
      if (wrong * 5 > n) continue
      const total = best[i - n].score + score * score * 0.5 - wrong
      if (total > best[i].score) best[i] = { score: total, back: n, word: known.word }
    }
  }
  const cuts = []
  for (let i = row.length; i > 0; i -= best[i].back) cuts.unshift({ from: i - best[i].back, to: i, word: best[i].word })
  const out = []
  let loose = []
  const flush = () => {
    if (loose.length) out.push({ text: plain(loose), known: false, gap: loose[0].gap })
    loose = []
  }
  for (const { from, to, word } of cuts) {
    if (word) {
      flush()
      out.push({ text: word, known: true, gap: row[from].gap })
    } else {
      if (row[from].gap) flush()
      loose.push(row[from])
    }
  }
  flush()
  // The stones run words together; between two known words a space is certain
  return out.map((part, i) => ({ ...part, gap: part.gap || Boolean(part.known && out[i - 1]?.known) }))
}
