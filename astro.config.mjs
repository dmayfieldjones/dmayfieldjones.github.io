import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'

// https://astro.build
export default defineConfig({
  site: 'https://mayfieldjones.com',
  outDir: './out',
  // The Interests page was folded into the homepage's altitude scroll
  redirects: {
    '/interests': '/',
  },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
})
