// The site and its data over http. Visitors read what is approved and may send in an inscription;
// everything else needs an admin's login.
import { readFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { COUNTED, FILES } from '../src/pages.js'
import { problem } from './store.js'

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.woff': 'font/woff', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8',
}
const MOST = 128 * 1024
const COOKIE = 'madhil'
// A random number that tells one browser from another, to count visitors
const VISITOR = 'visitor'
const YEAR = 365 * 24 * 3600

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

class Refused extends Error {
  constructor(status, reason) {
    super(reason)
    this.status = status
  }
}

/**
 * behindProxy: only where a proxy of ours stands before the server and sets x-forwarded-*;
 * otherwise anyone could pretend to be another address.
 */
export function makeApp({ store, dist, behindProxy = false }) {
  const badLogins = limiter(5, 15 * 60e3)
  const badNames = limiter(20, 15 * 60e3)
  const sent = limiter(20, 3600e3)
  // Many phones can share one address, so this is generous
  const viewed = limiter(300, 10 * 60e3)
  let hashing = 0

  const address = (req) =>
    (behindProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress
  const overHttps = (req) => behindProxy && req.headers['x-forwarded-proto'] === 'https'
  const cookieOf = (req, wanted) =>
    req.headers.cookie?.split(';').map((c) => c.trim().split('=')).find(([name]) => name === wanted)?.[1]
  const tokenOf = (req) => cookieOf(req, COOKIE)
  const cookie = (req, value, seconds, name = COOKIE) =>
    `${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${overHttps(req) ? '; Secure' : ''}`

  async function body(req) {
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new Refused(415, 'type')
    const parts = []
    let size = 0
    for await (const part of req) {
      size += part.length
      if (size > MOST) throw new Refused(413, 'size')
      parts.push(part)
    }
    try {
      return JSON.parse(Buffer.concat(parts).toString('utf8'))
    } catch {
      throw new Refused(400, 'json')
    }
  }

  // A page of another site must not act with the admin's login
  function fromHere(req) {
    const { origin, host } = req.headers
    if (origin !== `${overHttps(req) ? 'https' : 'http'}://${host}`) throw new Refused(403, 'origin')
  }

  async function api(req, path) {
    const { method } = req
    if (method !== 'GET') fromHere(req)
    const route = `${method} ${path}`

    if (route === 'GET /api/places') return [200, store.published()]
    if (route === 'POST /api/places') {
      const from = address(req)
      if (sent.full(from) || store.waiting() >= 500) throw new Refused(429, 'many')
      const place = await body(req)
      const wrong = problem(place)
      if (wrong) throw new Refused(400, wrong)
      sent.count(from)
      store.send(place)
      return [201, {}]
    }

    if (route === 'POST /api/views' || route === 'POST /api/downloads') {
      const from = address(req)
      if (viewed.full(from)) throw new Refused(429, 'many')
      viewed.count(from)
      const { page, file } = (await body(req)) ?? {}
      const isPage = path === '/api/views'
      if (isPage ? !COUNTED.includes(page) : !FILES.includes(file)) throw new Refused(400, isPage ? 'page' : 'file')
      // What the admins do themselves is not counted
      if (store.who(tokenOf(req))) return [200, {}]
      const given = cookieOf(req, VISITOR)
      const visitor = /^[\w-]{22}$/.test(given ?? '') ? given : randomBytes(16).toString('base64url')
      if (isPage) store.view(page, visitor)
      else store.download(file, visitor)
      return [200, {}, { 'set-cookie': cookie(req, visitor, YEAR, VISITOR) }]
    }

    if (route === 'POST /api/login') {
      const from = address(req)
      const { name, password } = (await body(req)) ?? {}
      if (typeof name !== 'string' || typeof password !== 'string' || name.length > 80 || password.length > 200)
        throw new Refused(400, 'shape')
      if (badLogins.full(from) || badNames.full(name) || hashing >= 4) throw new Refused(429, 'many')
      // Counted before the slow check, so many tries sent at once are counted too
      badLogins.count(from)
      badNames.count(name)
      hashing++
      let token
      try {
        token = await store.login(name, password)
      } finally {
        hashing--
      }
      if (!token) throw new Refused(401, 'login')
      badLogins.clear(from)
      badNames.clear(name)
      return [200, { name }, { 'set-cookie': cookie(req, token, store.seconds) }]
    }

    const admin = store.who(tokenOf(req))
    if (route === 'GET /api/me') return [200, { name: admin }]
    if (!admin) throw new Refused(401, 'login')

    if (route === 'POST /api/logout') {
      store.logout(tokenOf(req))
      return [200, {}, { 'set-cookie': cookie(req, '', 0) }]
    }
    if (route === 'GET /api/admin/places') return [200, store.all()]
    if (route === 'GET /api/admin/views') return [200, { ...store.views(), downloads: store.downloads() }]

    const id = path.match(/^\/api\/admin\/places\/([\w-]{1,64})$/)?.[1]
    if (id && method === 'DELETE') {
      if (!store.drop(admin, id)) throw new Refused(404, 'gone')
      return [200, {}]
    }
    if (id && method === 'PUT') {
      const { seen, place, approved } = (await body(req)) ?? {}
      if (typeof seen !== 'string' || (approved !== undefined && typeof approved !== 'boolean') || (!place && approved === undefined))
        throw new Refused(400, 'shape')
      const wrong = place && problem(place, { needsPlace: false, needsName: false })
      if (wrong) throw new Refused(400, wrong)
      const after = store.change(admin, id, seen, { place, approved })
      if (after === null) throw new Refused(404, 'gone')
      if (after === false) throw new Refused(409, 'changed')
      return [200, after]
    }
    throw new Refused(404, 'route')
  }

  async function file(path) {
    const name = normalize(path === '/' ? '/index.html' : path)
    const full = join(dist, name)
    if (!full.startsWith(dist + sep) || name.includes('\0') || /(^|[/\\])\./.test(name)) throw new Refused(404, 'file')
    let content
    try {
      content = await readFile(full)
    } catch {
      throw new Refused(404, 'file')
    }
    // Tells the page that there is a database behind it; on plain hosting there is none
    if (name.endsWith('index.html')) content = Buffer.from(content.toString('utf8').replace('<html', '<html data-store'))
    return [content, {
      'content-type': TYPES[extname(name)] ?? 'application/octet-stream',
      // Files under assets carry a new name whenever they change
      'cache-control': /^[/\\]assets[/\\]/.test(name) ? 'public, max-age=31536000, immutable' : 'no-cache',
    }]
  }

  const server = createServer({ requestTimeout: 20000, headersTimeout: 10000, maxHeaderSize: 16384 }, async (req, res) => {
    const always = {
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'content-security-policy': "frame-ancestors 'none'",
      'referrer-policy': 'no-referrer',
      ...(overHttps(req) && { 'strict-transport-security': 'max-age=31536000' }),
    }
    const json = (status, value, more = {}) => {
      res.writeHead(status, { ...always, 'content-type': 'application/json', 'cache-control': 'no-store', ...more })
      res.end(JSON.stringify(value))
    }
    let path = '/'
    try {
      try {
        path = decodeURIComponent(new URL(req.url, 'http://here').pathname)
      } catch {
        throw new Refused(400, 'address')
      }
      if (path.startsWith('/api/')) return json(...(await api(req, path)))
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new Refused(405, 'method')
      const [content, headers] = await file(path)
      res.writeHead(200, { ...always, ...headers, 'content-length': content.length })
      res.end(req.method === 'HEAD' ? undefined : content)
    } catch (error) {
      if (!(error instanceof Refused)) console.error(error)
      if (res.headersSent) return res.destroy()
      // What went wrong inside is never told outside
      json(error.status ?? 500, { error: error instanceof Refused ? error.message : 'server' }, error.status === 413 ? { connection: 'close' } : {})
    }
  })
  return server
}
