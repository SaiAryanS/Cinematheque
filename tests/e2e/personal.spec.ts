import { expect, test } from '@playwright/test'
test('legacy migration, import, local viewing, exhibition and export', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() =>
    localStorage.setItem(
      'cinematheque.watchlist.v1.fixture',
      JSON.stringify([
        {
          id: 1,
          title: 'The Last Screening',
          year: 2001,
          language: null,
          original: null,
          poster: null,
          savedAt: Date.now(),
        },
      ]),
    ),
  )
  await page.goto('/archive/watchlist')
  await expect(page.getByRole('heading', { name: 'The Last Screening' })).toBeVisible()
  await page.goto('/archive/settings')
  await page.getByLabel('CSV files', { exact: true }).setInputFiles({
    name: 'diary.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Name,Year,Watched Date,Rating\nRain,2006,2019-01-02,4.5'),
  })
  await page.getByRole('button', { name: 'Confirm import' }).click()
  await expect(page.getByText(/Import complete/)).toBeVisible()
  const saved = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download backup' }).click()
  expect((await saved).suggestedFilename()).toBe('cinematheque.json')
  await page.goto('/archive/wrapped')
  await expect(page.getByText(/Your first recorded film was Rain/)).toBeVisible()
  await page.getByText('Shareable artwork', { exact: true }).click()
  const png = page.waitForEvent('download')
  await page.getByText('Download PNG').click()
  expect((await png).suggestedFilename()).toBe('cinematheque.png')
  await page.goto('/archive/exhibitions')
  await page.getByLabel('Exhibition title').fill('Rain on film')
  await page.getByRole('button', { name: 'Create exhibition' }).click()
  await expect(page.locator('summary').filter({ hasText: 'Rain on film' })).toBeVisible()
  await page.goto('/archive/library')
  await page.getByText('Personal record · Rain').click()
  await page.getByLabel('Add to exhibition').selectOption({ label: 'Rain on film' })
  await page.getByLabel('Viewing date').fill('2021-01-01')
  await page.getByText('Log viewing').click()
  await expect(page.getByLabel('Viewing date')).toHaveValue('')
  await page.goto('/archive/diary')
  await expect(page.getByLabel('Viewing date')).toHaveCount(2)
  await page.goto('/archive/dna')
  await expect(page.getByRole('img', { name: 'Cinematic fingerprint' })).toBeVisible()
  await page.goto('/archive/settings')
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Clear archive' }).click()
  await expect(page.getByText('Archive cleared.')).toBeVisible()
  expect(
    await page.evaluate(() => localStorage.getItem('cinematheque.watchlist.v1.fixture')),
  ).toBeNull()
  await page.goto('/archive/watchlist')
  await expect(page.getByText('0 films', { exact: true })).toBeVisible()
})

test('backup validation, cancellation and manual resolution survive refresh', async ({ page }) => {
  const film = {
    kind: 'film',
    key: 'film:synthetic',
    title: 'Synthetic title',
    year: 2005,
    watched: true,
    added: 1,
    updated: 1,
    status: 'pending',
  }
  await page.goto('/archive/settings')
  const upload = (records: unknown[]) =>
    page.getByLabel('Restore JSON backup').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({ schema: 1, exported: new Date().toISOString(), records }),
      ),
    })
  await upload([{ bad: true }])
  await expect(page.getByText('Invalid or incompatible backup.')).toBeVisible()
  await upload([film])
  await page.getByRole('button', { name: 'Merge missing records' }).click()
  await expect(page.getByText('Backup restored.')).toBeVisible()
  await page.getByRole('link', { name: 'Library', exact: true }).click()
  let retry = false
  await page.route('**/api/films?query=*', async (r) => {
    if (!retry) {
      await new Promise((ok) => setTimeout(ok, 450))
    }
    await r
      .fulfill({
        json: {
          pages: 1,
          page: 1,
          total: 2,
          films: [1, 2].map((id) => ({
            id,
            title: film.title,
            year: 2005,
            original: null,
            language: 'en',
            poster: null,
          })),
        },
      })
      .catch(() => {})
  })
  await page.getByText('Match pending films').click()
  await page.getByText('Pause matching').click()
  await expect(page.getByText(/Matching paused/)).toBeVisible()
  retry = true
  await page.getByText('Match pending films').click()
  await expect(page.getByText('Film mapping · review')).toBeVisible()
  await page.getByText('Film mapping · review').click()
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page
    .getByRole('button', { name: /Synthetic title · 2005/ })
    .first()
    .click()
  await expect(page.getByText('Film mapping · confirmed')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Film mapping · confirmed')).toBeVisible()
})
