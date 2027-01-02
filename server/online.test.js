// The site on the Mac with the data of the one online
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { makeApp } from './app.js'
import { withStore } from './api.js'
import { makeOnline } from './online.js'

async function open(answer) {
  const asked = []
  const online = makeOnline('https://far.test', async (url, more = {}) => {
    asked.push({ url, ...more })
    return answer(url, more)
  })
  const dist = await mkdtemp(join(tmpdir(), 'madhil-'))
  await writeFile(join(dist, 'index.html'), '<html lang="ta">')
  const server = makeApp({ online, dist })
  await new Promise((go) => server.listen(0, '127.0.0.1', go))
  const here = `http://127.0.0.1:${server.address().port}`
  const send = (path, method, body, headers = {}) => fetch(here + path, { method, body: body && JSON.stringify(body), headers: { origin: here, 'content-type': 'application/json', ...headers } })
  return { asked, here, send, close: () => server.close() }
}
const json = (value, status = 200) => new Response(JSON.stringify(value), { status })

test('what visitors read and send is that of the site online', async () => {
  const s = await open((url, { method }) => (method === 'POST' ? json({ id: 'x' }, 201) : json([{ id: 'far' }])))
  assert.deepEqual(await (await fetch(`${s.here}/api/places`)).json(), [{ id: 'far' }])
  await fetch(`${s.here}/api/places/far/photo`)
  const sent = await s.send('/api/places', 'POST', { name: 'ஒன்று' }, { cookie: 'madhil=secret' })
  assert.equal(sent.status, 201)
  assert.deepEqual(s.asked.map(({ url }) => url), ['https://far.test/api/places', 'https://far.test/api/places/far/photo', 'https://far.test/api/places'])
  const [, , { headers, body }] = s.asked
  // As a page of that site, and without what this browser holds
  assert.deepEqual(headers, { origin: 'https://far.test', 'content-type': 'application/json' })
  assert.equal(JSON.parse(body).name, 'ஒன்று')
  s.close()
})

test('no login and nothing of the admins goes through the Mac, and nothing is counted', async () => {
  const s = await open(() => json({}))
  for (const [path, method] of [['/api/login', 'POST'], ['/api/salt', 'POST'], ['/api/admin/places', 'GET'], ['/api/admin/places', 'POST'], ['/api/admin/places/x', 'PUT'], ['/api/admin/places/x', 'DELETE'], ['/api/places/../admin/log', 'GET'], ['/api/places/x%2F..%2F..%2Fadmin/photo', 'GET']])
    assert.equal((await s.send(path, method, method === 'GET' ? undefined : {})).status, 403, path)
  assert.deepEqual(await (await fetch(`${s.here}/api/me`)).json(), { name: null })
  for (const path of ['/api/views', '/api/downloads']) assert.equal((await s.send(path, 'POST', { page: 'map' })).status, 200)
  assert.equal((await s.send('/api/places', 'POST', {}, { origin: 'https://other.test' })).status, 403)
  assert.equal((await s.send('/api/places', 'POST', { text: 'x'.repeat(700 * 1024) })).status, 413)
  assert.equal(s.asked.length, 0)
  s.close()
})

test('the page carries the words of the site online, and opens without the internet', async () => {
  let works = true
  const words = { 'map.near': 'அ "ஆ" & <இ>' }
  const s = await open(() => {
    if (!works) throw new Error('no internet')
    return new Response(withStore('<!doctype html><html lang="ta">', words, 'key'))
  })
  const page = await (await fetch(s.here)).text()
  assert.equal(page, withStore('<html lang="ta">', words, '', 'https://far.test'))
  assert.match(page, /data-online="https:\/\/far\.test"/)
  works = false
  assert.equal((await fetch(s.here)).status, 200)
  assert.equal((await fetch(`${s.here}/api/places`)).status, 502)
  s.close()
  const t = await open(() => {
    throw new Error('no internet')
  })
  assert.equal((await fetch(t.here)).status, 200)
  t.close()
})
