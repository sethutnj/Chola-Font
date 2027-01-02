import { apart } from './near.js'
import karikalan from '../assets/kings/karikalan.webp'
import kulottunga3 from '../assets/kings/kulottunga-3.webp'
import narasimhavarman from '../assets/kings/narasimhavarman.webp'
import nedunchezhiyan from '../assets/kings/nedunchezhiyan.webp'
import rajaraja1 from '../assets/kings/rajaraja-1.webp'
import rajaraja2 from '../assets/kings/rajaraja-2.webp'
import rajasimhan from '../assets/kings/rajasimhan.webp'
import rajendra1 from '../assets/kings/rajendra-1.webp'
import senguttuvan from '../assets/kings/senguttuvan.webp'
import sundaraPandyan from '../assets/kings/sundara-pandyan.webp'

// The kings of the Tamil land on the map: their family, when they ruled, and the place where they are best remembered.
// The coins are our own drawings. Of Rajaraja I, Rajendra I and Sundara Pandya such coins are known; for the others it is
// a coin of their family

export const LINES = [
  ['chera', 'சேரர்'],
  ['chola', 'சோழர்'],
  ['pandya', 'பாண்டியர்'],
  ['pallava', 'பல்லவர்'],
].map(([line, name]) => ({ line, name }))

// The colours of their points (badges.js): orange, teal, violet, gold
const TINT = { chola: 1, pandya: 5, chera: 4, pallava: 6, other: 2 }
// A coin of the family, for those of whom we have none
const FAMILY = { chola: karikalan, pandya: nedunchezhiyan, chera: senguttuvan, pallava: rajasimhan }

// The families take turns, so that coins beside one another differ
export const KINGS = [
  ['chola', 'முதலாம் இராசராசன்', '985 – 1014', 'தஞ்சைப் பெரிய கோவில்', [10.7828, 79.1318], rajaraja1],
  ['pandya', 'நெடுஞ்செழியன்', 'சங்க காலம்', 'மதுரை', [9.9195, 78.1193], nedunchezhiyan],
  ['chera', 'சேரன் செங்குட்டுவன்', 'சங்க காலம்', 'கரூர் (வஞ்சி)', [10.9601, 78.0766], senguttuvan],
  ['pallava', 'முதலாம் நரசிம்மவர்மன்', '630 – 668', 'மாமல்லபுரம்', [12.6163, 80.1927], narasimhavarman],
  ['chola', 'முதலாம் இராசேந்திரன்', '1012 – 1044', 'கங்கைகொண்ட சோழபுரம்', [11.2062, 79.4503], rajendra1],
  ['pandya', 'முதலாம் சடையவர்மன் சுந்தர பாண்டியன்', '1251 – 1268', 'திருவரங்கம்', [10.8625, 78.6897], sundaraPandyan],
  ['pallava', 'இராசசிம்மன்', '695 – 728', 'காஞ்சி கைலாசநாதர் கோயில்', [12.8423, 79.6897], rajasimhan],
  ['chola', 'கரிகாலன்', 'சங்க காலம்', 'கல்லணை', [10.8306, 78.8186], karikalan],
  ['chola', 'இரண்டாம் இராசராசன்', '1146 – 1173', 'தாராசுரம்', [10.9514, 79.3569], rajaraja2],
  ['chola', 'மூன்றாம் குலோத்துங்கன்', '1178 – 1218', 'திருபுவனம்', [10.9903, 79.4333], kulottunga3],
].map(([line, name, when, place, at, coin]) => ({ line, name, at, coin, icon: 'king', tint: TINT[line], sub: `${when} · ${place}` }))

/** The kings who came with their inscriptions (kin.js), to stand beside the ones above */
export function withNew(more) {
  const taken = KINGS.map(({ at }) => at)
  return [
    ...KINGS,
    ...more.map(({ name, line, dynasty, years, at }) => {
      // Coins on one place would hide each other: the later one stands a little way off
      let to = at
      for (let i = 1; to && taken.some((one) => apart(one, to) < 900); i++) to = [at[0] + 0.012 * Math.sqrt(i) * Math.sin(i * 2.4), at[1] + 0.012 * Math.sqrt(i) * Math.cos(i * 2.4)]
      if (to) taken.push(to)
      return { name, line, at: to, coin: FAMILY[line], icon: 'king', tint: TINT[line], sub: [dynasty, years && `கல்வெட்டு ஆண்டு ${years}`].filter(Boolean).join(' · ') || 'மன்னர்' }
    }),
  ]
}
