// On Cloudflare the password never leaves the browser: it sends a key made from it, slowly enough that a stolen
// database would not give the password away. The server keeps only a hash of that key.
export const ROUNDS = 600000

const url64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

/** salt: 22 letters, a different one for each admin */
export async function keyOf(password, salt) {
  const words = (text) => new TextEncoder().encode(text)
  const secret = await crypto.subtle.importKey('raw', words(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits'])
  return url64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: words(salt), iterations: ROUNDS }, secret, 256))
}
