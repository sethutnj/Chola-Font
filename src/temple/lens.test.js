import assert from 'node:assert/strict'
import test from 'node:test'
import { FITS, joined, layOut, lensSize } from './lens.js'

const WORLD = 256 * 2 ** 20
const at = (...steps) => steps.map(([x, y], i) => ({ id: `s${i}`, x: 0.7 + x / WORLD, y: 0.47 + y / WORLD }))

test('only inscriptions that would cover each other join', () => {
  const marks = at([0, 0], [20, 5], [200, 0])
  assert.deepEqual(joined(marks, WORLD).map(({ ids }) => ids), [['s0', 's1']])
  // Four times closer they stand apart again
  assert.deepEqual(joined(marks, WORLD * 4), [])
  // From far off all are one
  assert.equal(joined(marks, WORLD / 16)[0].ids.length, 3)
  assert.deepEqual(joined([], WORLD), [])
})

test('in the lens no round covers another, and none leaves it', () => {
  const spread = (n, wide) => at(...Array.from({ length: n }, (_, i) => [((i * 37) % 11) * wide, ((i * 53) % 7) * wide]))
  const cases = [at([0, 0], [20, 5]), at([0, 0], [0, 0]), at([0, 0], [0, 0], [0, 0], [0, 0]), at([0, 0], [1, 0], [30, 0]), spread(5, 3), spread(FITS, 2), spread(FITS, 0)]
  for (const size of [lensSize(600), lensSize(900)]) {
    for (const marks of cases) {
      const { places, rounds } = layOut(marks, size)
      for (const [x, y] of [...places, ...rounds]) assert.ok(Number.isFinite(x) && Math.hypot(x - size / 2, y - size / 2) < size / 2)
      rounds.forEach(([x, y], i) => rounds.slice(0, i).forEach(([a, b]) => assert.ok(Math.hypot(x - a, y - b) > 34, `${marks.length} in ${size}: ${Math.hypot(x - a, y - b)}`)))
    }
  }
})
