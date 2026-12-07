import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // '@/components/ui/button' instead of '../../components/ui/button'
    alias: { '@': new URL('./src', import.meta.url).pathname },
  },
  test: { environment: 'jsdom', setupFiles: ['./src/setupTests.ts'] },
  server: {
    // Forward /api/* to the Express server. The browser only ever talks to
    // the Vite origin, so the session cookie is same-origin: no CORS
    // preflights in dev, and no cross-site cookie settings to get wrong.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
})
