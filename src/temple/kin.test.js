import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { KING_NAMES, kingOf, reignsOf } from './kin.js'

const of = (king) => kingOf({ king })

test('each king of the map is known by his own name', () => {
  const page = readFileSync(new URL('./kings.js', import.meta.url), 'utf8')
  for (const name of KING_NAMES) {
    assert.equal(of(name), name)
    assert.ok(page.includes(`'${name}'`), name)
  }
  assert.equal(KING_NAMES.length, 10)
})

test('a king is known however his name is written', () => {
  for (const king of ['முதலாம் இராசேந்திர சோழன்', 'முதலாம் ராஜேந்திரன்', 'இராஜேந்திர சோழன்', 'முதலாம் இராசேந்திரசோழன்', 'Rajendra Chola I']) assert.equal(of(king), 'முதலாம் இராசேந்திரன்', king)
  for (const king of ['ராஜராஜன்', 'ராஜராஜ சோழன்', 'ஸ்ரீ இராஜராஜ தேவர்', 'முதலாம் ராசராச சோழன்']) assert.equal(of(king), 'முதலாம் இராசராசன்', king)
  assert.equal(of('இரண்டாம் ராஜராஜ சோழன்'), 'இரண்டாம் இராசராசன்')
  assert.equal(of('மூன்றாம் குலோத்துங்க சோழன்'), 'மூன்றாம் குலோத்துங்கன்')
  assert.equal(of('இரண்டாம் நரசிம்மவர்மன்'), 'இராசசிம்மன்')
  assert.equal(of('சடையவர்மன் சுந்தரபாண்டியன்'), 'முதலாம் சடையவர்மன் சுந்தர பாண்டியன்')
  assert.equal(of('கரிகால் சோழன்'), 'கரிகாலன்')
})

test('another king of a like name is not taken for him', () => {
  for (const king of ['', 'மூன்றாம் இராசராசன்', 'இரண்டாம் இராசேந்திரன்', 'வீரராசேந்திரன்', 'அதிராசேந்திரன்', 'முதலாம் குலோத்துங்கன்', 'குலோத்துங்கன்', 'ஆதித்த கரிகாலன்', 'மாறவர்மன் சுந்தர பாண்டியன்', 'முதலாம் பராந்தகன்'])
    assert.equal(of(king), null, king)
  assert.equal(kingOf(undefined), null)
})

test('a king who is not on the map comes by himself with his inscriptions, once however he is written', () => {
  const place = (id, king, dynasty, year, at = [10.9, 79.3]) => ({ id, at, more: { king, dynasty, year } })
  const { all, more } = reignsOf([
    place('a', 'பராந்தக சோழன்', 'சோழர்', '940', null),
    place('b', 'முதலாம் பராந்தகன்', 'சோழர்', 'சுமார் பொ.ஆ. 927', [11, 79]),
    place('c', 'இரண்டாம் பராந்தகன்', 'சோழர்'),
    place('d', 'இரண்டாம் நந்திவர்ம பல்லவன்', ''),
    place('e', 'கிருஷ்ணதேவராயர்', 'விஜயநகரர்', '1510'),
    place('f', 'ராஜராஜ சோழன்', 'சோழர்'),
    place('g', 'தெரியவில்லை', 'சோழர்'),
    place('h', ' - ', ''),
    { id: 'i', at: null },
  ])
  assert.deepEqual(more.map(({ name, line, years }) => [name, line, years]), [
    ['முதலாம் பராந்தகன்', 'chola', '927 – 940'],
    ['இரண்டாம் பராந்தகன்', 'chola', ''],
    ['இரண்டாம் நந்திவர்ம பல்லவன்', 'pallava', ''],
    ['கிருஷ்ணதேவராயர்', 'other', '1510'],
  ])
  assert.deepEqual(more[0].at, [11, 79])
  assert.deepEqual(all.get('முதலாம் பராந்தகன்').map(({ id }) => id), ['a', 'b'])
  assert.deepEqual(all.get('முதலாம் இராசராசன்').map(({ id }) => id), ['f'])
  assert.equal(all.size, 14)
})
