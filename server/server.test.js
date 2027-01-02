import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { makeApp } from './app.js'
import { jpeg } from './jpeg.test-help.js'
import { openStore } from './mac.js'

// The same tests for the server on the Mac and, from worker.test.js, for the one on Cloudflare
const cloud = globalThis.asCloud

const dir = mkdtempSync(join(tmpdir(), 'madhil-'))
const dist = join(dir, 'dist')
mkdirSync(join(dist, 'assets'), { recursive: true })
writeFileSync(join(dist, 'index.html'), '<!doctype html><html lang="ta"></html>')
writeFileSync(join(dist, 'assets', 'a.js'), '1')
writeFileSync(join(dir, 'secret.txt'), 'secret')

const password = randomBytes(12).toString('hex')
if (cloud) cloud.password = password
const good = { name: 'கல்வெட்டு', at: [10.78, 79.13], text: 'ஸ்வஸ்தி', about: '', by: 'அளித்தவர்' }
let store, base

async function site() {
  const s = cloud ? await cloud.open() : openStore(':memory:')
  await s.setAdmin('tester', password)
  const server = cloud ? cloud.serve(s, dist) : makeApp({ store: s, dist })
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready))
  open.push(server)
  return [s, `http://127.0.0.1:${server.address().port}`]
}
const open = []
// What a browser sends to log in
const proof = async (name, password) => (cloud ? { name, key: await cloud.key(name, password) } : { name, password })
const call = (path, { method = 'GET', body, cookie, origin, type = 'application/json', at = base } = {}) =>
  fetch(at + path, {
    method,
    headers: { ...(method !== 'GET' && { origin: origin ?? at, 'content-type': type }), ...(cookie && { cookie }) },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  })
const login = async (at = base) => {
  const got = await call('/api/login', { method: 'POST', body: await proof('tester', password), at })
  assert.equal(got.status, 200)
  return got.headers.get('set-cookie').split(';')[0]
}

before(async () => {
  ;[store, base] = await site()
})
after(() => open.forEach((s) => s.close()))

test('visitors see only what is approved', async () => {
  assert.equal((await call('/api/places', { method: 'POST', body: good })).status, 201)
  const seen = await (await call('/api/places')).json()
  assert.deepEqual(seen.map((p) => p.id), ['ravi-balur'])
})

test('what is sent cannot approve itself or choose its id', async () => {
  await call('/api/places', { method: 'POST', body: { ...good, name: 'x', approved: true, id: 'ravi-balur' } })
  const sent = (await store.all()).find((p) => p.name === 'x')
  assert.equal(sent.approved, false)
  assert.notEqual(sent.id, 'ravi-balur')
})

test('wrong data is refused', async () => {
  for (const change of [{ name: ' ' }, { text: '' }, { by: '' }, { at: null }, { at: [91, 0] }, { at: ['1', 2] }, { at: [1, 2, 3] }, { name: 'x'.repeat(121) }, { text: 5 }])
    assert.equal((await call('/api/places', { method: 'POST', body: { ...good, ...change } })).status, 400, JSON.stringify(change).slice(0, 40))
  assert.equal((await call('/api/places', { method: 'POST', body: '{' })).status, 400)
  assert.equal((await call('/api/places', { method: 'POST', body: 'null' })).status, 400)
  assert.equal((await call('/api/places', { method: 'POST', body: good, type: 'text/plain' })).status, 415)
  assert.equal((await call('/api/places', { method: 'POST', body: { ...good, text: 'x'.repeat(200000) } })).status, 413)
})

test('everything of the admin needs a login', async () => {
  const id = (await store.all())[0].id
  for (const [method, path] of [['GET', '/api/admin/places'], ['GET', '/api/admin/views'], ['GET', '/api/admin/log'], ['GET', '/api/admin/texts'], ['GET', '/api/admin/admins'], ['POST', '/api/admin/places'], ['PUT', '/api/admin/texts/about'], ['PUT', `/api/admin/places/${id}`], ['DELETE', `/api/admin/places/${id}`], ['POST', '/api/logout']])
    for (const cookie of [undefined, 'madhil=', 'madhil=made-up'])
      assert.equal((await call(path, { method, cookie, body: method === 'PUT' ? { approved: true, seen: '' } : undefined })).status, 401, `${method} ${path}`)
  assert.deepEqual(await (await call('/api/me')).json(), { name: null })
})

test('the login cookie is out of reach of scripts and other sites', async () => {
  const got = await call('/api/login', { method: 'POST', body: await proof('tester', password) })
  assert.match(got.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/)
})

test('approve, edit, hide and delete', async () => {
  const cookie = await login()
  await call('/api/places', { method: 'POST', body: { ...good, name: 'flow' } })
  let place = (await (await call('/api/admin/places', { cookie })).json()).find((p) => p.name === 'flow')
  const path = `/api/admin/places/${place.id}`
  const names = async () => (await (await call('/api/places')).json()).map((p) => p.name)
  const old = place.changed
  place = await (await call(path, { method: 'PUT', cookie, body: { seen: place.changed, approved: true } })).json()
  assert.ok((await names()).includes('flow'))
  assert.equal((await call(path, { method: 'PUT', cookie, body: { seen: old, place: good } })).status, 409)
  place = await (await call(path, { method: 'PUT', cookie, body: { seen: place.changed, place: { ...good, name: 'flow 2' } } })).json()
  assert.ok(place.approved)
  assert.ok((await names()).includes('flow 2'))
  place = await (await call(path, { method: 'PUT', cookie, body: { seen: place.changed, approved: false } })).json()
  assert.ok(!(await names()).includes('flow 2'))
  assert.equal((await call(path, { method: 'DELETE', cookie })).status, 200)
  assert.equal((await call(path, { method: 'DELETE', cookie })).status, 404)
  const record = (await store.log()).filter((l) => l.place === place.id)
  assert.deepEqual(record.map((l) => l.action), ['sent', 'approved', 'edited', 'hidden', 'deleted'])
  assert.equal(record.at(-1).admin, 'tester')
  assert.equal(JSON.parse(record.at(-1).before).name, 'flow 2')
})

test('another site cannot act with the login', async () => {
  const cookie = await login()
  const { id, changed } = (await store.all())[0]
  for (const origin of ['https://evil.example', 'null', ''])
    assert.equal((await call(`/api/admin/places/${id}`, { method: 'PUT', cookie, origin, body: { seen: changed, approved: true } })).status, 403)
})

test('logging out, and a new password, end the login', async () => {
  const [s, at] = await site()
  let cookie = await login(at)
  await call('/api/logout', { method: 'POST', cookie, at })
  assert.equal((await call('/api/admin/places', { cookie, at })).status, 401)
  cookie = await login(at)
  assert.equal((await call('/api/admin/places', { cookie, at })).status, 200)
  await s.setAdmin('tester', password)
  assert.equal((await call('/api/admin/places', { cookie, at })).status, 401)
})

test('guessing passwords is stopped, also many at once', async () => {
  const [, at] = await site()
  const tries = await Promise.all(
    Array.from({ length: 12 }, async () => call('/api/login', { method: 'POST', body: await proof('tester', 'wrong'), at })),
  )
  assert.ok(tries.every((r) => r.status === 401 || r.status === 429))
  assert.ok(tries.filter((r) => r.status === 401).length <= 5)
  for (let i = 0; i < 5; i++) await call('/api/login', { method: 'POST', body: await proof('tester', 'wrong'), at })
  assert.equal((await call('/api/login', { method: 'POST', body: await proof('tester', password), at })).status, 429)
})

test('an unknown name is answered like a wrong password', async () => {
  const [, at] = await site()
  const a = await call('/api/login', { method: 'POST', body: await proof('nobody', password), at })
  const b = await call('/api/login', { method: 'POST', body: await proof('tester', 'wrong'), at })
  assert.equal(a.status, b.status)
  assert.equal(await a.text(), await b.text())
})

test('too many sent from one place are stopped', async () => {
  const [, at] = await site()
  const got = []
  for (let i = 0; i < 22; i++) got.push((await call('/api/places', { method: 'POST', body: good, at })).status)
  assert.deepEqual([got[19], got[20], got[21]], [201, 429, 429])
})

test('views are counted page by page, and each visitor once', async () => {
  const [, at] = await site()
  const view = (page, cookie) => call('/api/views', { method: 'POST', body: { page }, cookie, at })
  const first = await view('home')
  const a = first.headers.get('set-cookie').split(';')[0]
  assert.match(first.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/)
  await view('home', a)
  await view('learn', a)
  const b = (await view('home')).headers.get('set-cookie').split(';')[0]
  assert.notEqual(a, b)
  const cookie = await login(at)
  assert.equal((await view('home', `${b}; ${cookie}`)).status, 200)
  for (const page of ['admin', 'made-up', undefined, 5]) assert.equal((await view(page, a)).status, 400)
  assert.notEqual((await view('scan', 'visitor=<script>')).headers.get('set-cookie').split(';')[0], 'visitor=<script>')
  const got = await (await call('/api/admin/views', { cookie, at })).json()
  assert.deepEqual([got.views, got.visitors], [5, 3])
  assert.deepEqual(Object.fromEntries(got.pages.map((p) => [p.page, [p.views, p.visitors]])), { home: [3, 2], learn: [1, 1], scan: [1, 1] })
})

test('downloads are counted apart from views', async () => {
  const [, at] = await site()
  const take = (file, cookie) => call('/api/downloads', { method: 'POST', body: { file }, cookie, at })
  const a = (await take('image')).headers.get('set-cookie').split(';')[0]
  await take('image', a)
  await take('cards', a)
  await take('image')
  for (const file of ['home', 'made-up', undefined]) assert.equal((await take(file, a)).status, 400)
  const cookie = await login(at)
  await take('image', `${a}; ${cookie}`)
  const got = await (await call('/api/admin/views', { cookie, at })).json()
  assert.deepEqual(Object.fromEntries(got.downloads.map((d) => [d.file, [d.times, d.visitors]])), { image: [3, 2], cards: [1, 1] })
  assert.equal(got.views, 0)
})

test('views sent without end are stopped', async () => {
  const [s, at] = await site()
  const got = await Promise.all(Array.from({ length: 310 }, () => call('/api/views', { method: 'POST', body: { page: 'home' }, at })))
  assert.equal(got.filter((r) => r.status === 200).length, 300)
  assert.equal((await s.views()).views, 300)
})

test('words are kept as words, not as commands', async () => {
  const name = `'); DROP TABLE places; --`
  await call('/api/places', { method: 'POST', body: { ...good, name, text: '<img src=x onerror=alert(1)>' } })
  assert.ok((await store.all()).some((p) => p.name === name))
})

test('only the files of the site are given', { skip: cloud && 'Cloudflare gives out the files itself' }, async () => {
  const raw = (path) =>
    new Promise((done) => {
      let all = ''
      const c = connect(new URL(base).port, '127.0.0.1', () => c.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`))
      c.on('data', (d) => (all += d)).on('close', () => done(all))
    })
  for (const path of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/assets/..%2f..%2fsecret.txt', '/..%5csecret.txt', '/.git/config', '/%00', '/%'])
    assert.doesNotMatch(await raw(path), /secret(?!\.)|HTTP\/1.1 (200|500)/, path)
  const page = await call('/')
  assert.match(await page.text(), /<html data-store/)
  assert.equal(page.headers.get('x-frame-options'), 'DENY')
  assert.equal(await (await call('/assets/a.js')).text(), '1')
})

test('no password can be read in the database', { skip: cloud && 'see worker.test.js' }, async () => {
  const file = join(dir, 'kept', 'a.db')
  const s = openStore(file)
  await s.setAdmin('tester', password)
  const token = await s.login('tester', password)
  s.close()
  const kept = readFileSync(file).toString('latin1')
  assert.ok(kept.includes('tester'))
  assert.ok(!kept.includes(password))
  assert.ok(!kept.includes(token))
})

test('an admin changes the words of a page, and the page carries them', async () => {
  const cookie = await login()
  const first = 'அறிமுகம்'
  const nasty = `<b> " & $& '</html>`
  const put = (body, page = 'about') => call(`/api/admin/texts/${page}`, { method: 'PUT', cookie, body })
  assert.equal((await put({ values: { 'about.title': nasty }, seen: { 'about.title': first } })).status, 200)
  const page = await (await call('/')).text()
  const held = page.match(/data-texts="([^"]*)"/)[1]
  assert.ok(!held.includes('<'))
  assert.deepEqual(JSON.parse(held.replaceAll('&lt;', '<').replaceAll('&quot;', '"').replaceAll('&amp;', '&')), { 'about.title': nasty })
  // Someone else had it open since before
  assert.equal((await put({ values: { 'about.title': 'x' }, seen: { 'about.title': first } })).status, 409)
  // Its first words again: nothing is kept
  assert.deepEqual(await (await put({ values: { 'about.title': first }, seen: { 'about.title': nasty } })).json(), {})
  assert.equal((await store.log()).filter((l) => l.action === 'texts').length, 2)
})

test('wrong words are refused, and none of them is kept', async () => {
  const cookie = await login()
  const put = (page, values) => call(`/api/admin/texts/${page}`, { method: 'PUT', cookie, body: { values, seen: values } })
  for (const [page, values] of [
    ['about', { 'about.title': ' ' }], ['about', { 'about.title': 5 }], ['about', { 'about.title': 'x'.repeat(61) }], ['about', { 'about.title': 'a\nb' }],
    ['about', { 'home.welcome': 'x' }], ['about', { __proto__x: 'x' }], ['about', {}], ['about', null], ['about', []],
    ['contact', { 'contact.instaLink': 'javascript:alert(1)' }], ['contact', { 'contact.faceLink': 'http://a.b' }], ['contact', { 'contact.email': 'a@b.c?bcc=d@e.f' }],
  ])
    assert.equal((await put(page, values)).status, 400, JSON.stringify(values))
  assert.equal((await put('nothing', { a: 'b' })).status, 404)
  assert.deepEqual(await store.texts(), {})
})

test('an admin adds an inscription; what is hidden is told apart from what waits', async () => {
  const cookie = await login()
  const got = await call('/api/admin/places', { method: 'POST', cookie, body: { place: { ...good, name: 'mine' }, approved: true } })
  assert.equal(got.status, 201)
  const { id, changed, hidden } = await got.json()
  assert.equal(hidden, false)
  assert.ok((await (await call('/api/places')).json()).some((p) => p.id === id))
  const put = (body) => call(`/api/admin/places/${id}`, { method: 'PUT', cookie, body })
  assert.equal((await (await put({ seen: changed, approved: false })).json()).hidden, true)
  assert.equal((await call('/api/admin/places', { method: 'POST', cookie, body: { place: { ...good, name: '' }, approved: true } })).status, 400)
  await store.send({ ...good, name: 'waits' })
  const waits = (await store.all()).find((p) => p.name === 'waits')
  assert.equal(waits.hidden, false)
  assert.equal((await store.change('tester', waits.id, waits.changed, { approved: false })).hidden, true)
  await store.drop('tester', waits.id)
  const log = (await (await call('/api/admin/log', { cookie })).json()).filter(({ name }) => name === 'mine')
  assert.deepEqual(log.slice(0, 2).map(({ action, name, admin }) => [action, name, admin]), [['hidden', 'mine', 'tester'], ['added', 'mine', 'tester']])
  assert.ok(!('before' in log[0]))
  const admins = await (await call('/api/admin/admins', { cookie })).json()
  assert.deepEqual(Object.keys(admins[0]), ['name', 'made'])
})

test('a change made at the same moment as another is refused, and not recorded', async () => {
  const cookie = await login()
  await store.send({ ...good, name: 'race' })
  const { id, changed } = (await store.all()).find((p) => p.name === 'race')
  const put = (name) => call(`/api/admin/places/${id}`, { method: 'PUT', cookie, body: { seen: changed, place: { ...good, name } } })
  const got = (await Promise.all([put('one'), put('two'), put('three')])).map((r) => r.status).sort()
  assert.deepEqual(got, [200, 409, 409])
  assert.equal((await store.log()).filter((l) => l.place === id && l.action === 'edited').length, 1)
})

test('the details of an inscription may be sent in, are kept by an admin, and stay when an older page saves', async () => {
  const cookie = await login()
  await call('/api/places', { method: 'POST', body: { ...good, name: 'more', more: { king: ' குந்தவை ', town: '', made: 'up' } } })
  let place = (await store.all()).find((p) => p.name === 'more')
  assert.deepEqual(place.more, { king: 'குந்தவை' })
  assert.equal(place.approved, false)
  for (const more of ['x', [], { king: 5 }, { king: 'x'.repeat(201) }]) assert.equal((await call('/api/places', { method: 'POST', body: { ...good, more } })).status, 400)
  const put = async (words) => {
    const got = await call(`/api/admin/places/${place.id}`, { method: 'PUT', cookie, body: { seen: place.changed, place: { ...good, name: 'more', ...words } } })
    if (got.ok) place = await got.json()
    return got.status
  }
  assert.equal(await put({ more: { king: ' இராசராசன் ', reign: '', made: 'up' } }), 200)
  assert.deepEqual(place.more, { king: 'இராசராசன்' })
  assert.equal(await put({}), 200)
  assert.deepEqual(place.more, { king: 'இராசராசன்' })
  for (const more of ['x', [], null, { king: 5 }, { king: 'x'.repeat(201) }]) assert.equal(await put({ more }), 400)
  assert.equal(await put({ more: {} }), 200)
  assert.deepEqual(place.more, {})
})

// The smallest thing that looks like a JPEG in base64
const photo = jpeg(97000)

test('a photograph comes with an inscription, and only an admin sees it', async () => {
  const [s, at] = await site()
  const cookie = await login(at)
  const send = (more) => call('/api/places', { method: 'POST', body: { ...good, name: 'pictured', ...more }, at })
  for (const wrong of ['', 'x', 5, null, 'iVBORw0KGgo=', '/9j/<svg>', '/9j/' + 'A'.repeat(500000)]) assert.equal((await send({ photo: wrong })).status, 400, String(wrong).slice(0, 20))
  assert.equal((await send({ text: 'x'.repeat(200000) })).status, 413)
  const { id } = await (await send({ photo, train: true })).json()
  const mine = async () => (await (await call('/api/admin/places', { cookie, at })).json()).find((p) => p.id === id)
  assert.deepEqual((await mine()).photo, { train: true, credit: good.by, shown: false })
  const path = `/api/admin/places/${id}/photo`
  assert.equal((await call(path, { at })).status, 401)
  assert.equal((await call(path, { method: 'DELETE', at })).status, 401)
  assert.equal((await (await call(path, { cookie, at })).json()).photo, photo)

  const { changed } = await mine()
  const after = await (await call(`/api/admin/places/${id}`, { method: 'PUT', cookie, body: { seen: changed, approved: true }, at })).json()
  assert.deepEqual(after.photo, { train: true, credit: good.by, shown: false })
  const shown = (await (await call('/api/places', { at })).json()).find((p) => p.id === id)
  assert.equal(shown.photo, undefined)
  assert.equal(shown.picture, undefined)
  assert.equal((await call(`/api/places/${id}/photo`, { at })).status, 404)
  assert.ok(!JSON.stringify(await s.log()).includes('/9j/'))

  assert.equal((await call(path, { method: 'DELETE', cookie, at })).status, 200)
  assert.equal((await call(path, { cookie, at })).status, 404)
  assert.equal((await mine()).photo, null)
  // With the inscription goes its photograph
  const other = await (await send({ photo })).json()
  assert.deepEqual((await (await call('/api/admin/places', { cookie, at })).json()).find((p) => p.id === other.id).photo, { train: false, credit: good.by, shown: false })
  await call(`/api/admin/places/${other.id}`, { method: 'DELETE', cookie, at })
  assert.equal(await s.photo(other.id), null)
})

test('visitors see a photograph once an admin shows it, with the name of whoever took it', async () => {
  const [s, at] = await site()
  const cookie = await login(at)
  const json = async (path, more) => (await call(path, { at, ...more })).json()
  const { id } = await json('/api/places', { method: 'POST', body: { ...good, name: 'seen', photo } })
  const open = `/api/places/${id}/photo`
  const path = `/api/admin${open.slice(4)}`
  const put = (body, more) => call(path, { method: 'PUT', body, cookie, at, ...more })
  const listed = async () => (await json('/api/places')).find((p) => p.id === id)

  assert.equal((await put({ credit: 'Ravi', shown: true }, { cookie: null })).status, 401)
  assert.equal((await call(path, { method: 'POST', body: { photo }, cookie: null, at })).status, 401)
  for (const wrong of [{}, { credit: ' ', shown: true }, { credit: 5, shown: true }, { credit: 'x', shown: 1 }, { credit: 'x'.repeat(121), shown: false }]) assert.equal((await put(wrong)).status, 400)
  assert.deepEqual(await (await put({ credit: ' Ravi ', shown: true })).json(), { photo: { train: false, credit: 'Ravi', shown: true } })
  // Not before the inscription itself is approved
  assert.equal((await call(open, { at })).status, 404)
  const found = (await json('/api/admin/places', { cookie })).find((p) => p.id === id)
  const after = await json(`/api/admin/places/${id}`, { method: 'PUT', cookie, body: { seen: found.changed, approved: true } })
  assert.equal(after.photo.credit, 'Ravi')
  assert.equal((await listed()).picture.credit, 'Ravi')
  assert.deepEqual(await json(open), { photo })

  // Another one in its place waits again, without a name
  const other = jpeg(52000, 'B')
  for (const wrong of [{}, { photo: 'x' }]) assert.equal((await call(path, { method: 'POST', body: wrong, cookie, at })).status, 400)
  assert.deepEqual(await json(path, { method: 'POST', body: { photo: other }, cookie }), { photo: { train: false, credit: '', shown: false } })
  assert.equal((await listed()).picture, undefined)
  assert.equal((await call(open, { at })).status, 404)
  await put({ credit: 'TASC', shown: true })
  assert.deepEqual(await json(open), { photo: other })
  await put({ credit: 'TASC', shown: false })
  assert.equal((await call(open, { at })).status, 404)
  await put({ credit: 'TASC', shown: true })
  assert.equal((await call(path, { method: 'DELETE', cookie, at })).status, 200)
  assert.equal((await listed()).picture, undefined)
  assert.equal((await put({ credit: 'x', shown: true })).status, 404)
  assert.equal((await call('/api/admin/places/none/photo', { method: 'POST', body: { photo }, cookie, at })).status, 404)
  assert.ok((await s.log()).some(({ action }) => action === 'photoShow'))
})

test('whoever sent an inscription can ask what became of it, and learns nothing else', async () => {
  const [, at] = await site()
  const cookie = await login(at)
  const send = async () => (await (await call('/api/places', { method: 'POST', body: good, at })).json()).id
  const ids = [await send(), await send(), await send(), '00000000-0000-4000-8000-000000000000']
  const all = await (await call('/api/admin/places', { cookie, at })).json()
  const turn = (id, approved) => call(`/api/admin/places/${id}`, { method: 'PUT', cookie, body: { seen: all.find((p) => p.id === id).changed, approved }, at })
  await turn(ids[1], true)
  await turn(ids[2], false)
  const got = await call(`/api/sent/${ids.join()}`, { at })
  assert.equal(got.status, 200)
  assert.deepEqual(await got.json(), { [ids[0]]: 'waiting', [ids[1]]: 'approved', [ids[2]]: 'no', [ids[3]]: 'no' })
  assert.notEqual((await call(`/api/sent/${Array(31).fill(ids[0]).join()}`, { at })).status, 200)
  assert.notEqual((await call("/api/sent/'", { at })).status, 200)
})

test('the devices of the admins are told, and only real services are ever asked', async () => {
  const [s, at] = await site()
  const cookie = await login(at)
  const put = (endpoint, method = 'POST', who = cookie) => call('/api/admin/alert', { method, cookie: who ?? undefined, body: { endpoint }, at })
  const mine = ['https://fcm.googleapis.com/fcm/send/a', 'https://web.push.apple.com/b', 'https://updates.push.services.mozilla.com/c']
  assert.equal((await put(mine[0], 'POST', null)).status, 401)
  assert.equal((await call('/api/admin/alert', { at })).status, 401)
  for (const wrong of ['https://evil.test/', 'http://fcm.googleapis.com/a', 'https://fcm.googleapis.com.evil.test/', 'https://fcm.googleapis.com@evil.test/', 'http://127.0.0.1/', 5])
    assert.equal((await put(wrong)).status, 400, String(wrong))
  const { key } = await (await call('/api/admin/alert', { cookie, at })).json()
  assert.equal(Buffer.from(key, 'base64url').length, 65)
  for (const one of mine) assert.equal((await put(one)).status, 200)

  const rung = []
  const service = async (to, { headers }) => {
    rung.push(to)
    assert.ok(headers.authorization.endsWith(`k=${key}`))
    return { status: to === mine[1] ? 410 : to === mine[2] ? 500 : 201 }
  }
  await s.tell('https://x.test', service)
  assert.deepEqual(rung.sort(), [...mine].sort())
  // One that is gone is not asked again; one that only failed is
  rung.length = 0
  await s.tell('https://x.test', service)
  assert.deepEqual(rung.sort(), [mine[0], mine[2]].sort())
  for (const one of mine) await put(one, 'DELETE')
  rung.length = 0
  await s.tell('https://x.test', service)
  assert.deepEqual(rung, [])
})

test('every inscription gets an id of its own, by year and month, which never comes twice', async () => {
  const [s, at] = await site()
  const cookie = await login(at)
  const month = new Date(Date.now() + 330 * 60e3).toISOString().slice(2, 7).replace('-', '')
  const send = async () => (await call('/api/places', { method: 'POST', body: good, at })).json()
  // The one that comes with the site is the first of this month here
  const sent = await Promise.all([send(), send(), send()])
  assert.deepEqual(sent.map(({ no }) => no).sort(), ['02', '03', '04'].map((n) => month + n))
  const added = await (await call('/api/admin/places', { method: 'POST', cookie, body: { place: good, approved: true }, at })).json()
  assert.equal(added.no, `${month}05`)
  // Gone for good, also its id
  await call(`/api/admin/places/${added.id}`, { method: 'DELETE', cookie, at })
  assert.equal((await send()).no, `${month}06`)
  // It stays through changes, and visitors see it
  const one = (await s.all()).find((p) => p.id === sent[0].id)
  const after = await (await call(`/api/admin/places/${one.id}`, { method: 'PUT', cookie, body: { seen: one.changed, approved: true }, at })).json()
  assert.equal(after.no, sent[0].no)
  assert.ok((await (await call('/api/places', { at })).json()).some((p) => p.no === sent[0].no))
})

test('the short address leads to the inscription on the map', async () => {
  const go = async (path) => {
    const got = await fetch(base + path, { redirect: 'manual' })
    return [got.status, got.headers.get('location')]
  }
  assert.deepEqual(await go('/mathil270101'), [302, '/#/map/mathil270101'])
  assert.deepEqual(await go('/Mathil2701100/'), [302, '/#/map/mathil2701100'])
  for (const path of ['/mathil', '/mathil1', '/mathil270101x', '/270101']) assert.equal((await go(path))[0], 404, path)
})

test('a visit is kept with its time, browser and place, never with an address, and goes when asked', async () => {
  const [s, at] = await site()
  const agent = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'
  const view = (body, cookie, method = 'POST') =>
    fetch(`${at}/api/views`, { method, headers: { origin: at, 'content-type': 'application/json', 'user-agent': agent, 'x-forwarded-for': '203.0.113.9', ...(cookie && { cookie }) }, body: body && JSON.stringify(body) })
  const a = (await view({ page: 'home', screen: '390x844', language: 'ta-IN', source: 'www.google.com', extra: 'x' })).headers.get('set-cookie').split(';')[0]
  await view({ page: 'map', screen: '<b>', language: 5, source: 'https://a.test/secret?q=1' }, a)
  await view({ page: 'home' })
  assert.equal((await call('/api/admin/visits', { at })).status, 401)
  const cookie = await login(at)
  const read = async () => (await call('/api/admin/visits', { cookie, at })).json()
  const got = await read()
  assert.deepEqual(got.total, { times: 3, visitors: 2 })
  const first = got.latest.find((v) => v.screen)
  assert.deepEqual([first.page, first.browser, first.system, first.device, first.screen, first.language, first.source], ['home', 'Chrome 141', 'Android 14', 'phone', '390x844', 'ta-IN', 'www.google.com'])
  const map = got.latest.find((v) => v.page === 'map')
  assert.deepEqual([map.screen, map.language, map.source], ['', '', ''])
  assert.deepEqual(got.by.browser, [{ name: 'Chrome', times: 3, visitors: 2 }])
  assert.equal(got.days.length, 1)
  assert.doesNotMatch(JSON.stringify(got), /203\.0\.113|127\.0\.0|192\.0\.2|visitor=/)
  // Older than a year: gone with the next view
  ;(s.raw ?? s.db.raw).prepare("UPDATE visits SET time = '2020-01-01T00:00:00.000Z' WHERE page = 'map'").run()
  await view({ page: 'learn' })
  assert.equal((await read()).latest.some((v) => v.page === 'map'), false)
  const gone = await view(undefined, a, 'DELETE')
  assert.equal(gone.status, 200)
  assert.match(gone.headers.get('set-cookie'), /^visitor=;.*Max-Age=0/)
  assert.equal((await read()).latest.some((v) => v.screen), false)
  assert.equal((await s.views()).visitors, 2)
})

test('the login goes by a guarded name over https, and photographs cannot be copied in bulk', { skip: cloud && 'the proxy is only before the Mac' }, async () => {
  const s = openStore(':memory:')
  await s.setAdmin('tester', password)
  const server = makeApp({ store: s, dist, behindProxy: true })
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready))
  open.push(server)
  const at = `http://127.0.0.1:${server.address().port}`
  const ask = (path, more = {}) =>
    fetch(at + path, { ...more, headers: { 'x-forwarded-proto': 'https', 'x-forwarded-for': '203.0.113.5', 'content-type': 'application/json', origin: at.replace('http:', 'https:'), ...more.headers } })
  const cookie = (await ask('/api/login', { method: 'POST', body: JSON.stringify({ name: 'tester', password }) })).headers.get('set-cookie')
  assert.match(cookie, /^__Host-madhil=.*Path=\/; HttpOnly; SameSite=Strict; .*Secure/)
  const mine = cookie.split(';')[0]
  assert.equal((await ask('/api/admin/visits', { headers: { cookie: mine } })).status, 200)
  assert.equal((await ask('/api/admin/visits', { headers: { cookie: mine.replace('__Host-', '') } })).status, 401)
  const page = await ask('/')
  assert.match(page.headers.get('content-security-policy'), /script-src 'self'.*frame-ancestors 'none'/)
  assert.equal(page.headers.get('cross-origin-resource-policy'), 'same-origin')
  const got = await Promise.all(Array.from({ length: 160 }, () => ask('/api/places/x/photo')))
  assert.equal(got.filter(({ status }) => status === 429).length, 10)
})
