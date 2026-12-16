import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5180'
export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: [
    {
      command:
        'backend/.venv/bin/python -m uvicorn main:app --app-dir backend --port 8011 --no-access-log',
      env: { CATALOGUE_MODE: 'fixture', TMDB_READ_ACCESS_TOKEN: '' },
      url: 'http://127.0.0.1:8011/api/health',
    },
    {
      command: 'npm run dev -- --port 5180 --strictPort --bypass-lock',
      env: { CINEMA_E2E: '1' },
      url: baseURL,
    },
  ],
})
