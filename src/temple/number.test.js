import assert from 'node:assert/strict'
import test from 'node:test'
import { inCholaLetters } from '../details.js'
import { codeOf, readCode, shortLink } from './number.js'

test('an id is read however it is typed', () => {
  for (const text of ['mathil270101', 'Mathil 270101', '270101', ' மதில் 270101 ', 'madhil-270101']) assert.equal(readCode(text), '270101', text)
  for (const text of ['ravi-balur', 'தஞ்சாவூர்', '12', '', '3f9c1e7a-52b4-4d0e-9a6b-270101270101']) assert.equal(readCode(text), null, text)
  assert.equal(readCode(codeOf('2701100')), '2701100')
  assert.equal(shortLink('/mathil270101'), '/#/map/mathil270101')
  assert.equal(shortLink('/assets/mathil270101'), null)
})

test('only Chola inscriptions, or those of no known dynasty, are shown in Chola letters', () => {
  for (const more of [undefined, {}, { dynasty: ' ' }, { dynasty: 'சோழர்' }, { dynasty: 'பிற்காலச் சோழர்' }, { dynasty: 'Chola' }]) assert.equal(inCholaLetters(more), true)
  for (const dynasty of ['பல்லவர்', 'பாண்டியர்', 'சேரர்', 'Pallava', 'விஜயநகரர்']) assert.equal(inCholaLetters({ dynasty }), false, dynasty)
})
