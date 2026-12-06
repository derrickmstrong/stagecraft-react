import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Forward /api/* to the Express server. The browser only ever talks to
    // the Vite origin, so the session cookie is same-origin: no CORS
    // preflights in dev, and no cross-site cookie settings to get wrong.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
})
