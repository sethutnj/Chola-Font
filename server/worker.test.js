// The server of Cloudflare, tested here with a database that answers like D1
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import { keyOf } from '../src/key.js'
import { adminSql, dataSql } from './cloud.js'
import { likeD1, openStore } from './mac.js'
import { oldOnes, schedule } from './daily.js'
import { ADD_MORE, CLOUD, NUMBER_ALL } from './schema.js'
import { makeStore } from './store.js'
import worker from './worker.js'

function serve(s, dist) {
  const ASSETS = {
    async fetch(req) {
      const { pathname } = new URL(req.url)
      const file = await readFile(join(dist, pathname === '/' ? 'index.html' : pathname)).catch(() => null)
      return new Response(file, { status: file ? 200 : 404 })
    },
  }
  return createServer(async (req, res) => {
    const asked = new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method,
      headers: { ...Object.fromEntries(Object.entries(req.headers).filter(([name]) => ['cookie', 'content-type', 'origin', 'user-agent'].includes(name))), 'cf-connecting-ip': '192.0.2.1' },
      ...(req.method !== 'GET' && { body: Readable.toWeb(req), duplex: 'half' }),
    })
    const got = await worker.fetch(asked, { DB: s.db, ASSETS })
    res.writeHead(got.status, Object.fromEntries(got.headers))
    res.end(Buffer.from(await got.arrayBuffer()))
  })
}

// Made once for each name and password: it is slow on purpose
const rows = new Map()
const rowOf = (name, password) => {
  const id = `${name} ${password}`
  if (!rows.has(id)) rows.set(id, adminSql(name, password))
  return rows.get(id)
}
const keys = new Map()
globalThis.asCloud = {
  serve,
  async open() {
    const mac = openStore(':memory:')
    const db = likeD1(':memory:', [])
    db.raw.exec(dataSql(mac.raw))
    return { ...makeStore(db, {}), db, setAdmin: async (name, password) => db.raw.exec(await rowOf(name, password)) }
  },
  async key(name, password) {
    const id = `${name} ${password}`
    // The salt of the one admin the tests make; a wrong name or password gives a wrong key
    const salt = (await rowOf('tester', globalThis.asCloud.password)).match(/VALUES \('tester', '([^']+)'/)[1]
    if (!keys.has(id)) keys.set(id, keyOf(password, salt))
    return keys.get(id)
  },
}
await import('./server.test.js')

const site = async () => {
  const s = await globalThis.asCloud.open()
  const ask = (path, body, headers = {}) =>
    worker.fetch(
      new Request(`https://x.test${path}`, body ? { method: 'POST', body: JSON.stringify(body), headers: { origin: 'https://x.test', 'content-type': 'application/json', ...headers } } : {}),
      { DB: s.db, ASSETS: { fetch: async () => new Response('<html lang="ta">') } },
    )
  return [s, ask]
}

test('a browser logs in with a key made from the password, over https only', async () => {
  const [s, ask] = await site()
  await s.setAdmin('tester', 'a long password')
  const { salt } = await (await ask('/api/salt', { name: 'tester' })).json()
  const got = await ask('/api/login', { name: 'tester', key: await keyOf('a long password', salt) })
  assert.equal(got.status, 200)
  assert.match(got.headers.get('set-cookie'), /; Secure/)
  assert.ok(got.headers.get('strict-transport-security'))
  // The password itself is not asked for, and does not help
  assert.equal((await ask('/api/login', { name: 'tester', password: 'a long password' })).status, 400)
})

test('the salt does not tell which admins there are', async () => {
  const [s, ask] = await site()
  await s.setAdmin('tester', 'a long password')
  const salt = async (name) => (await (await ask('/api/salt', { name })).json()).salt
  const [real, made, again, other] = [await salt('tester'), await salt('nobody'), await salt('nobody'), await salt('none')]
  assert.equal(real.length, made.length)
  assert.equal(made, again)
  assert.notEqual(made, other)
})

test('nothing that lets anyone in can be read in the database', async () => {
  const [s, ask] = await site()
  await s.setAdmin('tester', 'a long password')
  const { salt } = await (await ask('/api/salt', { name: 'tester' })).json()
  const key = await keyOf('a long password', salt)
  const token = (await ask('/api/login', { name: 'tester', key })).headers.get('set-cookie').match(/madhil=([^;]+)/)[1]
  const kept = JSON.stringify(['admins', 'sessions', 'log', 'tries'].map((table) => s.db.raw.prepare(`SELECT * FROM ${table}`).all()))
  assert.ok(kept.includes('tester'))
  for (const secret of ['a long password', key, token]) assert.ok(!kept.includes(secret))
})

test('what was on the Mac arrives whole, and is never written twice', async () => {
  const mac = openStore(':memory:')
  await mac.send({ name: "it's; -- 'x'", at: null, text: 'ஸ்வஸ்தி\nஸ்ரீ', about: '', by: 'a' })
  await mac.saveTexts('me', 'about', { 'about.title': 'புதிய "பெயர்"' }, { 'about.title': 'அறிமுகம்' })
  await mac.view('home', 'someone')
  const db = likeD1(':memory:', [])
  db.raw.exec(dataSql(mac.raw))
  const there = makeStore(db, {})
  for (const what of ['all', 'texts', 'views', 'log']) assert.deepEqual(await there[what](), await mac[what](), what)
  assert.throws(() => db.raw.exec(dataSql(mac.raw)))
  assert.equal((await there.all()).length, (await mac.all()).length)
})

test('the page opens even when its database does not answer', async () => {
  const broken = { prepare: () => ({ bind: () => ({ all: async () => { throw new Error('down') } }) }) }
  const log = console.error
  console.error = () => {}
  const got = await worker.fetch(new Request('https://x.test/'), { DB: broken, ASSETS: { fetch: async () => new Response('<html lang="ta">') } })
  console.error = log
  assert.equal(got.status, 200)
  assert.match(await got.text(), /data-store="key" data-texts="\{\}"/)
})

test('http is sent on to https', async () => {
  const got = await worker.fetch(new Request('http://x.test/?a=1'), {})
  assert.equal(got.status, 301)
  assert.equal(got.headers.get('location'), 'https://x.test/?a=1')
})

test('a database made before there were details gets them, and keeps all else', async () => {
  const s = await globalThis.asCloud.open()
  const before = await s.all()
  s.db.raw.exec('ALTER TABLE places DROP COLUMN more')
  s.db.raw.exec(ADD_MORE)
  assert.deepEqual(await s.all(), before)
  assert.ok(before[0].more.king)
  assert.throws(() => s.db.raw.exec(ADD_MORE))
})

test('the new tables come to a database already in use, and nothing in it changes', async () => {
  const s = await globalThis.asCloud.open()
  const before = await s.all()
  for (const table of ['photos', 'pictures', 'devices', 'alert', 'numbers', 'visits']) s.db.raw.exec(`DROP TABLE ${table}`)
  const update = CLOUD.map((line) => `${line};`).join('\n')
  s.db.raw.exec(update)
  s.db.raw.exec(update)
  assert.deepEqual(await s.all(), before)
})

test('of the daily copies the newest 30 stay, and nothing else is touched', () => {
  const days = Array.from({ length: 32 }, (_, i) => `cloud-${new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)}.sql`)
  assert.deepEqual(oldOnes(['log.txt', 'cloud-2026-12-31-20-30.sql', 'mine.sql', ...days.toReversed()]), days.slice(0, 2))
  assert.deepEqual(oldOnes(days.slice(0, 30)), [])
  assert.match(schedule({ node: '/a & b/node', script: '/s', log: '/l' }), /<string>\/a &amp; b\/node<\/string>/)
})

test('those already there are counted month by month as it is in India, and later ones go on from there', async () => {
  const s = await globalThis.asCloud.open()
  s.db.raw.exec('DELETE FROM numbers; DELETE FROM places')
  const add = (id, made) => s.db.raw.prepare("INSERT INTO places (id, name, text, about, by, made, changed) VALUES (?, '', '', '', '', ?, ?)").run(id, made, made)
  add('b', '2026-12-31T10:00:00.000Z')
  add('a', '2026-12-30T10:00:00.000Z')
  add('c', '2026-12-31T19:00:00.000Z') // after midnight in India
  s.db.raw.exec(NUMBER_ALL)
  const ids = async () => Object.fromEntries((await s.all()).map(({ id, no }) => [id, no]))
  assert.deepEqual(await ids(), { a: '261201', b: '261202', c: '270101' })
  add('d', '2027-01-09T10:00:00.000Z')
  add('e', '2026-12-01T10:00:00.000Z')
  s.db.raw.exec(NUMBER_ALL)
  assert.deepEqual(await ids(), { a: '261201', b: '261202', c: '270101', d: '270102', e: '261203' })
  // Past ninety-nine in a month it only grows longer
  for (let i = 0; i < 100; i++) add(`m${i}`, '2027-02-02T00:00:00.000Z')
  s.db.raw.exec(NUMBER_ALL)
  const all = Object.values(await ids())
  assert.ok(all.includes('2702100'))
  assert.equal(new Set(all).size, all.length)
})
