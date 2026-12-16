import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const e2e = process.env.CINEMA_E2E === '1'
const proxy = { '/api': e2e ? 'http://127.0.0.1:8011' : 'http://127.0.0.1:8000' }
export default defineConfig({
  cacheDir: e2e ? 'node_modules/.vite-e2e' : undefined,
  server: {
    host: '127.0.0.1',
    proxy,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/backend/**'] },
  },
  preview: { proxy },
  plugins: [react(), tailwindcss()],
  test: { include: ['tests/unit/**/*.test.ts'] },
})
