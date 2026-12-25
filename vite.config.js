import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Addresses start from the page itself, so the site also works in a folder such as /Chola-Font/
  base: './',
  plugins: [react()],
  server: { port: 5180, strictPort: true },
})
