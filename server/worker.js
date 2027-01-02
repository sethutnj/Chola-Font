// The same site on Cloudflare: its files, and its data in D1. See wrangler.jsonc
import { shortLink } from '../src/temple/number.js'
import { ALWAYS, HTTPS, PAGE, Refused, makeApi, withStore } from './api.js'
import { makeStore, short } from './store.js'

/** Whether two hashes are the same, taking as long either way */
const same = (a, b) => {
  let differ = a.length ^ b.length
  for (let i = 0; i < a.length; i++) differ |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return differ === 0
}

const made = new WeakMap()
function open(db) {
  if (made.has(db)) return made.get(db)
  const find = async (name) => (await db.prepare('SELECT salt, hash FROM admins WHERE name = ?').bind(name).all()).results[0]
  const store = makeStore(db, {
    async check(name, key) {
      const admin = await find(name)
      const given = await short(key)
      return same(given, admin?.hash ?? '0'.repeat(64)) && Boolean(admin)
    },
  })
  const salt = async (name) => {
    const admin = await find(name)
    if (admin) return { salt: admin.salt }
    // The same every time, as a real one would be
    const { value } = (await db.prepare('SELECT value FROM secret').all()).results[0]
    return { salt: (await short(`${value} ${name}`)).slice(0, 22) }
  }
  const opened = { store, api: makeApi({ store, salt }) }
  made.set(db, opened)
  return opened
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url)
    const https = url.protocol === 'https:'
    // Never in the open, except while it is tried on the Mac
    if (!https && !['localhost', '127.0.0.1'].includes(url.hostname)) {
      url.protocol = 'https:'
      return Response.redirect(url, 301)
    }
    const always = { ...ALWAYS, ...(https && HTTPS) }
    const json = (status, value, more = {}) =>
      new Response(JSON.stringify(value), { status, headers: { ...always, 'content-type': 'application/json', 'cache-control': 'no-store', ...more } })
    try {
      const { store, api } = open(env.DB)
      if (url.pathname.startsWith('/api/')) {
        let path
        try {
          path = decodeURIComponent(url.pathname)
        } catch {
          throw new Refused(400, 'address')
        }
        return json(...(await api(req, { path, address: req.headers.get('cf-connecting-ip') ?? 'here', https, here: url.origin, place: req.cf, later: (work) => ctx?.waitUntil(work) })))
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new Refused(405, 'method')
      const to = shortLink(url.pathname)
      if (to) return new Response(null, { status: 302, headers: { ...always, location: to, 'cache-control': 'no-store' } })
      const page = await env.ASSETS.fetch(new Request(url))
      if (url.pathname !== '/' || !page.ok) return page
      let texts = {}
      try {
        texts = await store.texts()
      } catch (error) {
        // Without its database the page still opens, with the words it comes with
        console.error(error)
      }
      return new Response(req.method === 'HEAD' ? null : withStore(await page.text(), texts, 'key'), {
        headers: { ...always, ...PAGE, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' },
      })
    } catch (error) {
      if (!(error instanceof Refused)) console.error(error)
      return json(error.status ?? 500, { error: error instanceof Refused ? error.message : 'server' })
    }
  },
}
