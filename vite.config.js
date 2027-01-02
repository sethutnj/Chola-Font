import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// What the published page may load: its own files, and the pictures of the map's background. Nothing from other sites can run,
// and the page cannot send forms or be given another base address.
const policy = [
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

// Only in the build: the development server needs scripts inside the page
const secure = {
  name: 'secure-page',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
    { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
  ],
}

export default defineConfig({
  // Addresses start from the page itself, so the site also works in a folder such as /Chola-Font/
  base: './',
  // Lets the screen sizes have names (@custom-media, at the top of src/index.css)
  css: { transformer: 'lightningcss', lightningcss: { drafts: { customMedia: true } } },
  plugins: [react(), secure],
  server: { port: 5180, strictPort: true },
})
