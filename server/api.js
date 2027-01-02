// What the site answers, on the Mac and on Cloudflare alike. Visitors read what is approved and may send in an inscription;
// everything else needs an admin's login.
import { COUNTED, FILES } from '../src/pages.js'
import { SETS, wrongText } from '../src/texts.js'
import { isService } from './alert.js'
import { cleanPhoto } from './photo.js'
import { POLICY } from './policy.js'
import { visitOf } from './visit.js'
import { problem, random, wrongPhoto } from './store.js'

const MOST = 128 * 1024
// An inscription may come with a photograph
const WITH_PHOTO = 620 * 1024
const COOKIE = 'madhil'
// A random number that tells one browser from another, to count visitors
const VISITOR = 'visitor'
const YEAR = 365 * 24 * 3600

/** One line to the internet has millions of IPv6 addresses, the first half of them alike; to change among them is no way round a limit */
export function lineOf(address) {
  const plain = address.replace(/^::ffff:(?=\d+\.)/i, '').replace(/%.*/, '')
  if (!plain.includes(':')) return plain
  const [head, tail] = plain.toLowerCase().split('::')
  const parts = head.split(':').filter(Boolean)
  const after = (tail ?? '').split(':').filter(Boolean)
  while (tail !== undefined && parts.length + after.length < 8) parts.push('0')
  return [...parts, ...after].slice(0, 4).map((part) => part.replace(/^0+(?=.)/, '')).join(':')
}

/** Counts events for each key within a time; true once there are too many */
function limiter(most, ms) {
  const seen = new Map()
  const recent = (key) => (seen.get(key) ?? []).filter((t) => Date.now() - t < ms)
  return {
    full: (key) => recent(key).length >= most,
    count(key) {
      if (seen.size > 5000) for (const k of seen.keys()) if (!recent(k).length) seen.delete(k)
      seen.set(key, [...recent(key), Date.now()])
    },
    clear: (key) => seen.delete(key),
  }
}

export class Refused extends Error {
  constructor(status, reason) {
    super(reason)
    this.status = status
  }
}

/**
 * api(request, { path, address, https, here }): the answer to a request to /api/…, or a Refused thrown.
 * here: the site's own origin. keyed: the browser sends a key made from the password, since the password itself is
 * too much work to check on Cloudflare's free plan. salt(name) then tells it how.
 * place: about where the visitor is, where the server can tell. later(work): goes on with something after the answer; tell(site): tells the admins' devices
 */
export function makeApi({ store, salt, tell = store.tell }) {
  const keyed = Boolean(salt)
  // Many phones can share one address, so these are generous. Kept in memory: writing each one down would cost more than it saves
  const viewed = limiter(300, 10 * 60e3)
  const salted = limiter(60, 10 * 60e3)
  // Nobody looks at so many photographs, but a program that copies them all does
  const looked = limiter(150, 10 * 60e3)
  const read = limiter(600, 10 * 60e3)
  let hashing = 0

  const cookieOf = (req, wanted) =>
    req.headers.get('cookie')?.split(';').map((c) => c.trim().split('=')).find(([name]) => name === wanted)?.[1]
  // Over https under a name that no other site, not even one of a neighbouring address, can write
  const loginName = (https) => (https ? `__Host-${COOKIE}` : COOKIE)
  const cookie = (https, value, seconds, name) =>
    `${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${https ? '; Secure' : ''}`

  async function body(req, most = MOST) {
    if (!/^application\/json\b/.test(req.headers.get('content-type') ?? '')) throw new Refused(415, 'type')
    const parts = []
    let size = 0
    for await (const part of req.body ?? []) {
      size += part.length
      if (size > most) throw new Refused(413, 'size')
      parts.push(part)
    }
    try {
      return JSON.parse(await new Blob(parts).text())
    } catch {
      throw new Refused(400, 'json')
    }
  }

  return async function api(req, { path, address: from, https, here, place, later = (work) => work }) {
    const { method } = req
    const address = lineOf(from)
    const token = cookieOf(req, loginName(https))
    const few = (limit) => {
      if (limit.full(address)) throw new Refused(429, 'many')
      limit.count(address)
    }
    // A page of another site must not act with the admin's login
    if (method !== 'GET' && req.headers.get('origin') !== here) throw new Refused(403, 'origin')
    const route = `${method} ${path}`

    if (route === 'GET /api/places') {
      few(read)
      return [200, await store.published()]
    }
    if (route === 'POST /api/places') {
      const { photo: given, train, ...place } = (await body(req, WITH_PHOTO)) ?? {}
      // Without the photograph it may be no longer than anything else
      if (JSON.stringify(place).length > MOST) throw new Refused(413, 'size')
      const wrong = problem(place) ?? (given === undefined ? null : wrongPhoto(given))
      if (wrong) throw new Refused(400, wrong)
      const photo = given && cleanPhoto(given)
      if (photo === null) throw new Refused(400, 'photo')
      if ((await store.waiting()) >= 500 || !(await store.may('send', address, 20, 3600e3))) throw new Refused(429, 'many')
      if (photo !== undefined && !(await store.roomForPhoto())) throw new Refused(507, 'photo')
      const sent = await store.send(place, photo, train === true)
      // Not for each of very many
      later(store.may('tell', '', 12, 3600e3).then((may) => may && tell(here)).catch((error) => console.error(error)))
      return [201, sent]
    }
    const seen = path.match(/^\/api\/places\/([\w-]{1,64})\/photo$/)?.[1]
    if (seen && method === 'GET') {
      few(looked)
      const photo = await store.shownPhoto(seen)
      if (!photo) throw new Refused(404, 'gone')
      return [200, { photo }]
    }
    const sent = path.match(/^\/api\/sent\/([\da-f-]{36}(?:,[\da-f-]{36}){0,29})$/)?.[1]
    if (sent && method === 'GET') return [200, await store.became([...new Set(sent.split(','))])]

    if (route === 'POST /api/views' || route === 'POST /api/downloads') {
      few(viewed)
      const { page, file, ...told } = (await body(req)) ?? {}
      const isPage = path === '/api/views'
      if (isPage ? !COUNTED.includes(page) : !FILES.includes(file)) throw new Refused(400, isPage ? 'page' : 'file')
      // What the admins do themselves is not counted
      if (await store.who(token)) return [200, {}]
      const given = cookieOf(req, VISITOR)
      const visitor = /^[\w-]{22}$/.test(given ?? '') ? given : random(16)
      if (isPage) await store.view(page, visitor, visitOf(req.headers.get('user-agent') ?? '', told, place))
      else await store.download(file, visitor)
      return [200, {}, { 'set-cookie': cookie(https, visitor, YEAR, VISITOR) }]
    }

    // Who does not want to be counted: what was kept goes, and the number with it
    if (route === 'DELETE /api/views') {
      few(viewed)
      const given = cookieOf(req, VISITOR)
      if (/^[\w-]{22}$/.test(given ?? '')) await store.forgetVisitor(given)
      return [200, {}, { 'set-cookie': cookie(https, '', 0, VISITOR) }]
    }

    if (keyed && route === 'POST /api/salt') {
      few(salted)
      const { name } = (await body(req)) ?? {}
      if (typeof name !== 'string' || !name || name.length > 80) throw new Refused(400, 'shape')
      return [200, await salt(name)]
    }
    if (route === 'POST /api/login') {
      const { name, [keyed ? 'key' : 'password']: given } = (await body(req)) ?? {}
      if (typeof name !== 'string' || typeof given !== 'string' || name.length > 80 || given.length > 200) throw new Refused(400, 'shape')
      if (hashing >= 4) throw new Refused(429, 'many')
      hashing++
      let begun
      try {
        // Counted before the slow check, so many tries sent at once are counted too
        if (!(await store.may('login', address, 5, 15 * 60e3)) || !(await store.may('name', name, 20, 15 * 60e3))) throw new Refused(429, 'many')
        begun = await store.login(name, given)
      } finally {
        hashing--
      }
      if (!begun) throw new Refused(401, 'login')
      await store.forget('login', address)
      await store.forget('name', name)
      return [200, { name }, { 'set-cookie': cookie(https, begun, store.seconds, loginName(https)) }]
    }

    const admin = await store.who(token)
    if (route === 'GET /api/me') return [200, { name: admin }]
    if (!admin) throw new Refused(401, 'login')

    if (route === 'POST /api/logout') {
      await store.logout(token)
      return [200, {}, { 'set-cookie': cookie(https, '', 0, loginName(https)) }]
    }
    if (route === 'GET /api/admin/places') return [200, await store.all()]
    if (route === 'GET /api/admin/visits') return [200, await store.visits()]
    if (route === 'GET /api/admin/views') return [200, { ...(await store.views()), downloads: await store.downloads() }]

    if (route === 'GET /api/admin/alert') return [200, { key: await store.alertKey() }]
    if (route === 'POST /api/admin/alert' || route === 'DELETE /api/admin/alert') {
      const { endpoint } = (await body(req)) ?? {}
      if (typeof endpoint !== 'string' || !isService(endpoint)) throw new Refused(400, 'endpoint')
      if (method === 'DELETE') await store.dropDevice(endpoint)
      else {
        await store.alertKey()
        await store.addDevice(admin, endpoint)
      }
      return [200, {}]
    }

    if (route === 'GET /api/admin/texts') return [200, await store.texts()]
    if (route === 'GET /api/admin/log') return [200, await store.recent(200)]
    if (route === 'GET /api/admin/admins') return [200, await store.admins()]
    if (route === 'POST /api/admin/places') {
      const { place, approved } = (await body(req)) ?? {}
      if (typeof approved !== 'boolean') throw new Refused(400, 'shape')
      const wrong = problem(place, { needsPlace: false, needsName: false })
      if (wrong) throw new Refused(400, wrong)
      return [201, await store.add(admin, place, approved)]
    }

    const page = path.match(/^\/api\/admin\/texts\/([a-z]{1,20})$/)?.[1]
    if (page && method === 'PUT') {
      const fields = SETS.find((set) => set.page === page)?.fields
      if (!fields) throw new Refused(404, 'page')
      const { values, seen } = (await body(req)) ?? {}
      const isMap = (value) => value && typeof value === 'object' && !Array.isArray(value)
      const keys = isMap(values) && isMap(seen) ? Object.keys(values) : []
      if (!keys.length || keys.some((key) => !fields.some((field) => field.key === key))) throw new Refused(400, 'shape')
      for (const key of keys) {
        const wrong = wrongText(key, values[key])
        if (wrong) throw new Refused(400, wrong)
      }
      const after = await store.saveTexts(admin, page, values, seen)
      if (!after) throw new Refused(409, 'changed')
      return [200, after]
    }

    const pictured = path.match(/^\/api\/admin\/places\/([\w-]{1,64})\/photo$/)?.[1]
    if (pictured && method === 'GET') {
      const photo = await store.photo(pictured)
      if (!photo) throw new Refused(404, 'gone')
      return [200, { photo }]
    }
    if (pictured && method === 'POST') {
      const { photo: given } = (await body(req, WITH_PHOTO)) ?? {}
      const photo = wrongPhoto(given) ? null : cleanPhoto(given)
      if (!photo) throw new Refused(400, 'photo')
      if (!(await store.roomForPhoto())) throw new Refused(507, 'photo')
      const after = await store.addPhoto(admin, pictured, photo)
      if (!after) throw new Refused(404, 'gone')
      return [201, { photo: after }]
    }
    if (pictured && method === 'PUT') {
      const { credit, shown } = (await body(req)) ?? {}
      // No photograph is shown without saying whose it is
      if (typeof credit !== 'string' || typeof shown !== 'boolean' || credit.length > 120 || (shown && !credit.trim())) throw new Refused(400, 'credit')
      const after = await store.showPhoto(admin, pictured, credit, shown)
      if (!after) throw new Refused(404, 'gone')
      return [200, { photo: after }]
    }
    if (pictured && method === 'DELETE') {
      if (!(await store.dropPhoto(admin, pictured))) throw new Refused(404, 'gone')
      return [200, { photo: null }]
    }

    const id = path.match(/^\/api\/admin\/places\/([\w-]{1,64})$/)?.[1]
    if (id && method === 'DELETE') {
      if (!(await store.drop(admin, id))) throw new Refused(404, 'gone')
      return [200, {}]
    }
    if (id && method === 'PUT') {
      const { seen, place, approved } = (await body(req)) ?? {}
      if (typeof seen !== 'string' || (approved !== undefined && typeof approved !== 'boolean') || (!place && approved === undefined))
        throw new Refused(400, 'shape')
      const wrong = place && problem(place, { needsPlace: false, needsName: false })
      if (wrong) throw new Refused(400, wrong)
      const after = await store.change(admin, id, seen, { place, approved })
      if (after === null) throw new Refused(404, 'gone')
      if (after === false) throw new Refused(409, 'changed')
      return [200, after]
    }
    throw new Refused(404, 'route')
  }
}

export const ALWAYS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'content-security-policy': "frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
  // Camera, microphone and place only for the site's own pages, and nothing else a browser could give
  'permissions-policy':
    'camera=(self), microphone=(self), geolocation=(self), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=(), display-capture=(), browsing-topics=()',
  // No window of another site holds on to ours, and no other site shows our files as its own
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
}
/** With the page itself */
export const PAGE = { 'content-security-policy': `${POLICY}; frame-ancestors 'none'` }
export const HTTPS = { 'strict-transport-security': 'max-age=31536000' }

/** The page, told that there is a database behind it, and the words an admin changed. kind: 'key' where the browser makes a key of the password. online: the site whose data it shows, where the admins log in */
export function withStore(html, texts, kind = '', online = '') {
  const held = JSON.stringify(texts).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
  return html.replace('<html', () => `<html data-store${kind && `="${kind}"`}${online && ` data-online="${online}"`} data-texts="${held}"`)
}
