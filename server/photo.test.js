import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ALWAYS, PAGE, lineOf } from './api.js'
import { jpeg } from './jpeg.test-help.js'
import { cleanPhoto } from './photo.js'

const plain = (photo) => Buffer.from(photo, 'base64').toString('latin1')

test('where a photograph was taken is cut out of it, and the picture stays', () => {
  const given = jpeg(3000, 'B', { notes: 'Exif GPS 10.7828 79.1318', behind: 'hidden words' })
  assert.match(plain(given), /GPS 10\.7828/)
  const kept = cleanPhoto(given)
  assert.doesNotMatch(plain(kept), /GPS|Exif|hidden/)
  assert.equal(kept, jpeg(3000, 'B'))
  assert.equal(cleanPhoto(kept), kept)
})

test('what is no whole JPEG is refused', () => {
  const whole = Buffer.from(jpeg(300), 'base64')
  for (const wrong of ['', '!!', '/9j/', '/9j/AAAA', whole.subarray(0, 200).toString('base64'), Buffer.from('<svg onload=alert(1)>').toString('base64')]) assert.equal(cleanPhoto(wrong), null)
})

test('a real picture file goes through', () => {
  const kept = cleanPhoto(readFileSync(new URL('../public/share.jpg', import.meta.url)).toString('base64'))
  assert.ok(kept?.startsWith('/9j/'))
})

test('addresses of one line count as one', () => {
  assert.equal(lineOf('2001:db8:1:2:aaaa::1'), lineOf('2001:0db8:0001:0002:ffff:1:2:3'))
  assert.notEqual(lineOf('2001:db8:1:2::1'), lineOf('2001:db8:1:3::1'))
  assert.equal(lineOf('::ffff:192.0.2.7'), '192.0.2.7')
  assert.equal(lineOf('192.0.2.7'), '192.0.2.7')
  assert.equal(lineOf('::1'), '0:0:0:0')
})

test('the files on Cloudflare carry the same protections as the answers', () => {
  const file = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').toLowerCase()
  for (const [name, value] of Object.entries(ALWAYS)) assert.ok(file.includes(`${name}: ${value}`.toLowerCase()), name)
  assert.match(PAGE['content-security-policy'], /default-src 'none'.*frame-ancestors 'none'/)
})
