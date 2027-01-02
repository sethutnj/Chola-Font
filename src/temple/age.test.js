import assert from 'node:assert/strict'
import test from 'node:test'
import { agesOf, ofAge } from './age.js'

const of = (...years) => years.map((year, i) => ({ id: String(i), more: { year } }))

test('the slider knows how many are of each century', () => {
  const { from, to, centuries, hill } = agesOf(of('1010', 'சுமார் பொ.ஆ. 1015', '1100', '12 ஆம் நூற்றாண்டு', '', undefined))
  assert.deepEqual([from, to], [600, 1300])
  assert.deepEqual(centuries.map(({ many }) => many), [0, 0, 0, 0, 3, 1, 0])
  assert.equal(centuries[0].c, 7)
  assert.equal(hill.length, 71)
  assert.equal(Math.max(...hill.map(([, n]) => n)), 1)
  assert.equal(hill.find(([, n]) => n === 1)[0], 1010)
})

test('it reaches further for an inscription of another time, and is not there without two years', () => {
  assert.deepEqual([agesOf(of('450', '1650')).from, agesOf(of('450', '1650')).to], [400, 1700])
  assert.equal(agesOf(of('1010', '')), null)
  assert.equal(agesOf([]), null)
})

test('only those of the chosen years are left', () => {
  const ids = (span) => ofAge(of('1010', '1100', '1101', '11 ஆம் நூற்றாண்டு', ''), span).map(({ id }) => id).join('')
  assert.equal(ids([1001, 1100]), '013')
  assert.equal(ids([1050, 1200]), '123')
  assert.equal(ids([600, 900]), '')
})
