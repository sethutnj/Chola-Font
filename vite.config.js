import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { POLICY } from './server/policy.js'

// Only in the build: the development server needs scripts inside the page
const secure = {
  name: 'secure-page',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' },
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
