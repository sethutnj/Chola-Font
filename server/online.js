// The site on the Mac with the data of the one online: what visitors read comes from there, and what they send goes there.
// The admins log in there too, never here: over the Wi-Fi a password would go in the open.
import { Refused } from './api.js'

export const SITE = 'https://mathil.madhil.workers.dev'
// An inscription with its photograph, as in api.js
const MOST = 620 * 1024
const WAIT = 12000
const FRESH = 15000

const OPEN = {
  GET: /^\/api\/(places|places\/[\w-]{1,64}\/photo|sent\/[\da-f,-]{36,1200})$/,
  POST: /^\/api\/places$/,
}

const plain = (text) => text.replaceAll('&lt;', '<').replaceAll('&quot;', '"').replaceAll('&amp;', '&')

/** { api, texts }, in place of the Mac's own database. site: the address of the one online */
export function makeOnline(site = SITE, get = fetch) {
  const ask = async (path, more) => {
    try {
      return await get(`${site}${path}`, { redirect: 'error', signal: AbortSignal.timeout(WAIT), ...more })
    } catch {
      throw new Refused(502, 'online')
    }
  }
  let words = {}
  let asked = 0
  return {
    site,
    /** The words an admin changed stand in the page itself. Without the internet, those of the last time */
    async texts() {
      if (Date.now() - asked < FRESH) return words
      try {
        const page = await (await ask('/')).text()
        const held = page.match(/^[^]{0,300}?<html[^>]* data-texts="([^"]*)"/)?.[1]
        if (held !== undefined) words = JSON.parse(plain(held))
        asked = Date.now()
      } catch {
        // The page opens all the same
      }
      return words
    },
    async api(req, { path, here }) {
      const { method } = req
      // Opened on the Mac it is mostly ourselves: not counted
      if (/^\/api\/(views|downloads)$/.test(path)) return [200, {}]
      if (path === '/api/me') return [200, { name: null }]
      if (!OPEN[method]?.test(path)) throw new Refused(403, 'online')
      if (method === 'GET') {
        const got = await ask(path)
        return [got.status, await got.json()]
      }
      // Only from our own page, as there
      if (req.headers.get('origin') !== here) throw new Refused(403, 'origin')
      if (!/^application\/json\b/.test(req.headers.get('content-type') ?? '')) throw new Refused(415, 'type')
      const parts = []
      let size = 0
      for await (const part of req.body ?? []) {
        size += part.length
        if (size > MOST) throw new Refused(413, 'size')
        parts.push(part)
      }
      const got = await ask(path, { method, headers: { origin: site, 'content-type': 'application/json' }, body: Buffer.concat(parts) })
      return [got.status, await got.json()]
    },
  }
}
