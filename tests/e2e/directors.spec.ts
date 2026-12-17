import { test, expect } from '@playwright/test'

test('directory, gallery, credits, timeline and shared saves', async ({ page }) => {
  await page.goto('/lobby#directory')
  await page.getByRole('link', { name: 'The Director’s Room' }).press('Enter')
  await expect(page.locator('.portrait-list li')).toHaveCount(13)
  await page
    .locator('.portrait-list')
    .getByRole('link', { name: /Christopher Nolan/ })
    .press('Enter')
  await expect(page.locator('.career li')).toHaveCount(6)
  await expect(page.locator('.essentials li')).toHaveCount(6)
  await expect(page.locator('.continue').getByText(/Interstellar/)).toHaveAttribute(
    'href',
    '/exhibitions/beyond-the-frame',
  )
  await page.getByRole('combobox').selectOption('old')
  await expect(page.locator('.posters .record-name').first()).toHaveText('Memento')
  await page.locator('.essentials').getByRole('button', { name: 'Save film: Memento' }).click()
  await expect(
    page.locator('.posters').getByRole('button', { name: /Remove from saved films: Memento/ }),
  ).toBeVisible()
  await page.locator('.essentials h3 a').first().click()
  await expect(
    page.locator('.screening').getByRole('button', { name: /Remove from saved films/ }),
  ).toBeVisible()
  await page.locator('.director a').click()
  await expect(page.locator('h1')).toHaveText('Christopher Nolan')
})
test('search opens a factual profile with no invented timeline', async ({ page }) => {
  await page.goto('/directors')
  const search = page.getByRole('searchbox')
  await search.fill('nobody')
  await expect(page.getByText(/No people found/)).toBeVisible()
  await search.fill('Motwane')
  await page.getByRole('link', { name: /Vikramaditya/ }).click()
  await expect(page.locator('.posters li')).toHaveCount(2)
  await expect(page.locator('.career')).toHaveCount(0)
  await page.locator('.posters a').first().click()
  await page.locator('.director a').click()
  await expect(page.locator('h1')).toHaveText('Vikramaditya Motwane')
})
test('profile loading, retry, mobile and wide layouts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let resume!: () => void
  const wait = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route(
    '**/api/people/21684',
    async (route) => {
      await wait
      await route.fulfill({ status: 502, json: { message: 'Profile unavailable' } })
    },
    { times: 1 },
  )
  await page.goto('/directors/bong-joon-ho')
  await expect(page.locator('.result-state')).toBeVisible()
  resume()
  await expect(page.getByRole('alert')).toContainText('Profile unavailable')
  await page.getByText('Try again').click()
  await expect(page.locator('.essentials h3').last()).toHaveText('Mickey 17')
  for (const path of ['/directors/bong-joon-ho', '/directors/satyajit-ray', '/directors']) {
    await page.goto(path)
    await expect(page.locator('h1')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 390, 768, 1280, 1728]) {
      await page.setViewportSize({ width, height: 840 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }
})

test('Ray search, trilogy, shared watchlist and Era III', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/directors')
  await page.getByRole('searchbox').fill('Satyajit')
  await page.locator('.lookup a[href="/directors/satyajit-ray"]').press('Enter')
  await expect(page.locator('.artist h1')).toHaveText('Satyajit Ray')
  await expect(page.locator('.essentials .series')).toHaveCount(3)
  await expect(page.locator('.essentials li')).toHaveCount(6)
  await page
    .locator('.essentials')
    .getByRole('button', { name: 'Save film: Pather Panchali' })
    .click()
  await page.locator('.essentials h3 a').first().click()
  await expect(
    page
      .locator('.screening')
      .getByRole('button', { name: /Remove from saved films: Pather Panchali/ }),
  ).toBeVisible()
  await page.locator('.director a').click()
  await page.locator('.essentials a[href="/timeline#horizons"]').click()
  await expect(page.locator('#horizons')).toBeInViewport()
  await page.locator('#horizons a[href="/directors/satyajit-ray"]').click()
  await expect(page.locator('.identity')).toHaveText('The Poetry of Ordinary Life')
})
