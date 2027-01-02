import assert from 'node:assert/strict'
import test from 'node:test'
import { visitOf } from './visit.js'

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Safari/605.1.15'
const told = (agent, more) => {
  const { browser, system, device } = visitOf(agent, more)
  return [browser, system, device]
}

test('browsers, systems and devices are told apart', () => {
  assert.deepEqual(told(MAC), ['Safari 18', 'macOS', 'computer'])
  assert.deepEqual(told(MAC, { touch: true }), ['Safari 18', 'iPadOS', 'tablet'])
  assert.deepEqual(told('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'), ['Safari 18', 'iOS 18', 'phone'])
  assert.deepEqual(told('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 361.0.0'), ['Instagram 361', 'iOS 18', 'phone'])
  assert.deepEqual(told('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0'), ['Edge 141', 'Windows', 'computer'])
  assert.deepEqual(told('Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Safari/537.36'), ['Samsung Internet 27', 'Android 13', 'tablet'])
  assert.equal(visitOf('Googlebot/2.1').browser, 'Bot')
  assert.deepEqual(told(''), ['', '', ''])
})

test('of the place only the country, region and city are taken', () => {
  const visit = visitOf(MAC, {}, { country: 'IN', region: 'Tamil Nadu', city: 'Thanjavur', latitude: '10.78', postalCode: '613001' })
  assert.deepEqual([visit.country, visit.region, visit.city], ['IN', 'Tamil Nadu', 'Thanjavur'])
  assert.doesNotMatch(JSON.stringify(visit), /10\.78|613001/)
  assert.deepEqual(Object.values(visitOf(undefined, undefined, { country: 'x', city: 5 })).filter(Boolean), [])
})
