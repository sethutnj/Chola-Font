// The site and its data over http, on the Mac
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { Readable } from 'node:stream'
import { shortLink } from '../src/temple/number.js'
import { ALWAYS, HTTPS, PAGE, Refused, makeApi, withStore } from './api.js'

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.woff': 'font/woff', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

/**
 * behindProxy: only where a proxy of ours stands before the server and sets x-forwarded-*;
 * otherwise anyone could pretend to be another address.
 * online: in place of a store, the data of the site online (online.js).
 */
export function makeApp({ store, online, dist, behindProxy = false, tell }) {
  const api = online ? online.api : makeApi({ store, tell })
  const address = (req) =>
    (behindProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress
  const overHttps = (req) => behindProxy && req.headers['x-forwarded-proto'] === 'https'

  async function file(path) {
    const name = normalize(path === '/' ? '/index.html' : path)
    const full = join(dist, name)
    if (!full.startsWith(dist + sep) || name.includes('\0') || /(^|[/\\])[._]/.test(name)) throw new Refused(404, 'file')
    let content
    try {
      content = await readFile(full)
    } catch {
      throw new Refused(404, 'file')
    }
    if (name.endsWith('index.html')) content = Buffer.from(withStore(content.toString('utf8'), await (online ?? store).texts(), '', online?.site))
    return [content, {
      ...(name.endsWith('.html') && PAGE),
      'content-type': TYPES[extname(name)] ?? 'application/octet-stream',
      // Files under assets carry a new name whenever they change
      'cache-control': /^[/\\]assets[/\\]/.test(name) ? 'public, max-age=31536000, immutable' : 'no-cache',
    }]
  }

  return createServer({ requestTimeout: 20000, headersTimeout: 10000, maxHeaderSize: 16384 }, async (req, res) => {
    const https = overHttps(req)
    const always = { ...ALWAYS, ...(https && HTTPS) }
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
      if (path.startsWith('/api/')) {
        const { method } = req
        const headers = Object.fromEntries(['cookie', 'content-type', 'origin', 'user-agent'].filter((name) => req.headers[name] !== undefined).map((name) => [name, req.headers[name]]))
        const hasBody = method !== 'GET' && method !== 'HEAD'
        let asked
        try {
          asked = new Request('http://here', { method, headers, ...(hasBody && { body: Readable.toWeb(req), duplex: 'half' }) })
        } catch {
          throw new Refused(400, 'request')
        }
        return json(...(await api(asked, { path, address: address(req), https, here: `${https ? 'https' : 'http'}://${req.headers.host}` })))
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new Refused(405, 'method')
      const to = shortLink(path)
      if (to) {
        res.writeHead(302, { ...always, location: to, 'cache-control': 'no-store' })
        return res.end()
      }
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
}
