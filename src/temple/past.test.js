import assert from 'node:assert/strict'
import test from 'node:test'
import { reignsOf } from './kin.js'
import { findPast, whenOf } from './past.js'

const KINGS = [
  ['chola', 'முதலாம் இராசராசன்', '985 – 1014 · தஞ்சை'],
  ['chola', 'முதலாம் இராசேந்திரன்', '1012 – 1044 · கங்கைகொண்ட சோழபுரம்'],
  ['chola', 'இரண்டாம் இராசராசன்', '1146 – 1173 · தாராசுரம்'],
  ['chola', 'கரிகாலன்', 'சங்க காலம் · கல்லணை'],
  ['pallava', 'இராசசிம்மன்', '695 – 728 · காஞ்சி'],
  ['pandya', 'நெடுஞ்செழியன்', 'சங்க காலம் · மதுரை'],
].map(([line, name, sub]) => ({ line, name, sub }))
const PLACES = [
  ['a', 'முதலாம் இராசேந்திர சோழன்', 'சுமார் பொ.ஆ. 1015'],
  ['b', 'முதலாம் இராசராச சோழன்', '1010'],
  ['c', '', '12 ஆம் நூற்றாண்டு'],
  ['d', '', ''],
].map(([id, king, year]) => ({ id, name: id, more: { king, year } }))
const find = (text) => {
  const { kings, stones } = findPast(text, PLACES, KINGS, reignsOf(PLACES).all)
  return [kings.map((k) => k.name), stones.map((p) => p.id).join('')]
}

test('a time is known however it is written', () => {
  for (const text of ['1015', 'பொ.ஆ. 1015', 'கி.பி. 1015', 'சுமார் பொ.ஆ. 1015', '1015 CE', '௧௦௧௫']) assert.deepEqual(whenOf(text), [1015, 1015], text)
  for (const text of ['1010-1020', '1010 – 1020', '1020 to 1010', '1010 முதல் 1020 வரை']) assert.deepEqual(whenOf(text), [1010, 1020], text)
  for (const text of ['11 ஆம் நூற்றாண்டு', '11ஆம் நூற்', '11th century', 'பொ.ஆ. 11 ஆம் நூற்றாண்டு', 'பதினொன்றாம் நூற்றாண்டு']) assert.deepEqual(whenOf(text), [1001, 1100], text)
  for (const text of ['', '11', 'தஞ்சாவூர்', 'கி.மு. 300', 'சக 940', '270101', undefined]) assert.equal(whenOf(text), null, text)
})

test('a year brings who ruled then, and the inscriptions of then and of nearby years', () => {
  assert.deepEqual(find('1013'), [['முதலாம் இராசராசன்', 'முதலாம் இராசேந்திரன்'], 'ab'])
  assert.deepEqual(find('11 ஆம் நூற்றாண்டு'), [['முதலாம் இராசராசன்', 'முதலாம் இராசேந்திரன்'], 'ab'])
  assert.deepEqual(find('1012-1020')[1], 'a')
  assert.deepEqual(find('1150'), [['இரண்டாம் இராசராசன்'], 'c'])
  assert.deepEqual(find('1500'), [[], ''])
})

test('a king is found by his name in Tamil or English, with his inscriptions', () => {
  for (const text of ['இராசேந்திரன்', 'ராஜேந்திர', 'முதலாம் இராசேந்திர சோழன்', 'Rajendra', 'rajendra chola', 'Rajendran']) assert.deepEqual(find(text), [['முதலாம் இராசேந்திரன்'], 'a'], text)
  for (const text of ['ராஜராஜ சோழன்', 'Rajaraja', 'raja raja']) assert.deepEqual(find(text), [['முதலாம் இராசராசன்', 'இரண்டாம் இராசராசன்'], 'b'], text)
  assert.deepEqual(find('கரிகால்')[0], ['கரிகாலன்'])
  assert.deepEqual(find('பல்லவர்')[0], ['இராசசிம்மன்'])
  assert.equal(find('சோழர்')[0].length, 4)
  assert.deepEqual(find('சங்க காலம்')[0], ['கரிகாலன்', 'நெடுஞ்செழியன்'])
  for (const text of ['தஞ்சாவூர்', 'கும்பகோணம்', 'Madurai', 'ரா']) assert.deepEqual(find(text)[0], [], text)
})
