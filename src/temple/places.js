// The inscriptions with a known place, in any temple or town.
// at: [latitude, longitude], or null until someone marks it there.
// Marks made on this phone are kept only here, and stand before the ones that came with the site.
const KNOWN = [
  {
    id: 'ravi-balur',
    name: 'இரவி பாளூர் கல்வெட்டு',
    text:
      'ஸ்வஸ்தி ஸ்ரீ உடையார் ஸ்ரீ ராஜராஜீச்சரமுடையார்க்கு ஸ்ரீகார்யம் செய்கின்ற ஆற்றூருடையான் நக்கன் தோன்றி ' +
      'உடையார் கோயிலில் திருச்சுற்று மாளிகையில் ஆலயத்து உமாபரமேஸ்வரியார்க்கு உடையார் ஸ்ரீராஜராஜதேவர்க்கு யாண்டு ' +
      'இருபத்தொன்பதாவது வரை குடுத்தன கல்லில் வெட்டியபடி ஆலயத்து உமாபரமேஸ்வரியார்க்கு சாத்தியருள குடுத்த தாலி ஒன்று ' +
      'பொன் ஆடவல்லானால் ஒரு கழஞ்சரை\n' +
      'இவர்க்கே ஸ்ரீராஜராஜதேவர் சிறுதனத்து இரட்ட குலகால தெரிந்த உடநிலை குதிரைச் சேவகரில் உடையார் கோயிலில் கல்லில் ' +
      'எழுத்து வெட்டுவிக்கின்ற அருமொழி தேவ வளநாட்டு வண்டாழை வேளூர்க் கூற்றத்து சாத்தங்குடி வெள்ளாளன் இரவி ' +
      'பாளூருடையார் ஸ்ரீ ராஜேந்திர சோழ தேவர்க்கு யாண்டு மூன்றாவது வரை குடுத்த பட்டைக்காரை ஒன்று பொன் ஆடவல்லான் ' +
      'என்றும் கல்லால் நிறை முக்காலே மூன்று மஞ்சாடி',
    about:
      'பெரிய கோவிலில் கல்லில் எழுத்து வெட்டுவித்தவர் இரவி பாளூர் என்று சொல்லும் கல்வெட்டு இது. ' +
      'உமாபரமேஸ்வரி அம்மனுக்கு அவர் பொன்னால் ஆன பட்டைக்காரை ஒன்றைக் கொடுத்ததை இது பதிவு செய்கிறது.',
    at: null,
  },
]

const KEY = 'madhil-places'

function own() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(kept) ? kept.filter((p) => p?.id && typeof p.text === 'string') : []
  } catch {
    return []
  }
}

export function allPlaces() {
  const mine = new Map(own().map((p) => [p.id, p]))
  const known = KNOWN.map((p) => ({ ...p, ...mine.get(p.id), known: true }))
  return [...known, ...[...mine.values()].filter((p) => !KNOWN.some((k) => k.id === p.id))]
}

/** False when the browser cannot keep it */
export function keepPlace({ known: _, ...place }) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...own().filter((p) => p.id !== place.id), place]))
    return true
  } catch {
    return false
  }
}

export function dropPlace(id) {
  try {
    localStorage.setItem(KEY, JSON.stringify(own().filter((p) => p.id !== id)))
  } catch {
    // Nothing was kept then either
  }
}

export const placesFile = (places) =>
  new Blob([JSON.stringify({ format: 'madhil-places', version: 1, items: places.map(({ known: _, ...p }) => p) }, null, 1)], {
    type: 'application/json',
  })
