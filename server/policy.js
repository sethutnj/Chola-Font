// What the published page may load: its own files, and the pictures of the map's background. Nothing from other sites can run,
// and the page cannot send forms or be given another base address. Written into the page by vite.config.js, and sent with it by the servers
export const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org",
  "connect-src 'self'",
  // The admin's panel on a phone's home screen
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')
