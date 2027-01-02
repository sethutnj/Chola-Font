// Tells the admins' phones and computers that an inscription has come in: Web Push, the way built into browsers.
// Only "something is there" is sent, without a name or a word of it; alert.js on the device has the text.
import { url64 } from './store.js'

// The makers of the browsers, who alone can reach them. Anything else is refused, so that the server cannot be sent elsewhere
const SERVICES = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*notify\.windows\.com$/]
const SIGN = { name: 'ECDSA', namedCurve: 'P-256' }
const DAY = 24 * 3600

export function isService(address) {
  try {
    const url = new URL(address)
    return address.length <= 1000 && url.protocol === 'https:' && !url.port && !url.username && SERVICES.some((name) => name.test(url.hostname))
  } catch {
    return false
  }
}

const bytes = (words) => Uint8Array.from(atob(words.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
const encode = (value) => url64(new TextEncoder().encode(JSON.stringify(value)))

/** A new key of the site's own, as it is kept in the database */
export async function newKey() {
  const { privateKey } = await crypto.subtle.generateKey(SIGN, true, ['sign', 'verify'])
  return JSON.stringify(await crypto.subtle.exportKey('jwk', privateKey))
}

/** The half of it that browsers are told */
export function openHalf(kept) {
  const { x, y } = JSON.parse(kept)
  return url64(new Uint8Array([4, ...bytes(x), ...bytes(y)]))
}

/** Whether it arrived: 'yes', 'gone' when the device no longer wants it, or 'no' */
export async function ring(endpoint, kept, site, send = fetch) {
  const key = await crypto.subtle.importKey('jwk', JSON.parse(kept), SIGN, false, ['sign'])
  const words = `${encode({ typ: 'JWT', alg: 'ES256' })}.${encode({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + DAY / 2, sub: site })}`
  const signed = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(words))
  const { status } = await send(endpoint, {
    method: 'POST',
    headers: { authorization: `vapid t=${words}.${url64(new Uint8Array(signed))}, k=${openHalf(kept)}`, ttl: String(DAY), urgency: 'normal' },
    redirect: 'manual',
  })
  return status >= 200 && status < 300 ? 'yes' : [404, 410].includes(status) ? 'gone' : 'no'
}
