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
    // Launch Day Hop was renamed
    '/hop': '/salt-fork',
  },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
})
