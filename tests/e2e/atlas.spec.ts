import { expect, test } from '@playwright/test'
import { regions, regionPath } from '../../src/features/atlas/regions'

test('lobby, keyboard map, gallery and directory return', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/lobby#directory')
  await page.getByRole('link', { name: 'The Cinematic Atlas' }).press('Enter')
  await page.getByText('Explore the Atlas', { exact: false }).click()
  const map = page.locator('.atlas-map')
  await expect(map.locator('button')).toHaveCount(12)
  await map.getByRole('button', { name: 'Japan' }).hover()
  await expect(page.locator('#chart-selection')).toContainText('Between Silence and Spectacle')
  await map.getByRole('button', { name: 'India' }).press('Enter')
  await expect(page.locator('#chart-selection a')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.atlas h1')).toHaveText('A Cinema of Many Voices')
  await expect(page.locator('.atlas-essay a[href^="/directors/"]')).toHaveCount(4)
  await page.locator('.atlas .folio a').first().click()
  await expect(page.locator('#regions')).toBeFocused()
  await expect(page.locator('.chart nav a')).toHaveCount(12)
})
test('shared saves, film details and connected museum rooms', async ({ page }) => {
  await page.goto('/atlas/india')
  await expect(
    page.locator('.atlas-selection a[href="/exhibitions/the-human-condition"]'),
  ).toHaveCount(1)
  await expect(page.locator('.atlas-selection a[href="/directors/satyajit-ray"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Save film: Anbe Sivam' }).click()
  await page.locator('.atlas-selection h3 a[href="/films/26910"]').click()
  await expect(page.locator('.screening h1')).toHaveText('Anbe Sivam')
  await expect(page.locator('.screening button.save-full')).toHaveAccessibleName(
    /Remove from saved/,
  )
  await page.goBack()
  await page.locator('.atlas-selection a[href="/timeline#horizons"]').click()
  await expect(page.locator('#horizons')).toBeInViewport()
})
test('compact directory, regional deep links and responsive entries', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/atlas')
  await expect(page.locator('.atlas-map')).toBeHidden()
  await page.locator('.chart nav a').last().press('Enter')
  await expect(page.locator('.atlas h1')).toHaveText(regions[11].title)
  for (const region of regions) {
    await page.goto(regionPath(region.slug))
    await expect(page.locator('.atlas h1')).toHaveText(region.title)
    await expect(page.locator('.atlas-selection .save-full')).toHaveCount(6)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
  for (const path of ['/atlas', '/atlas/mainland-china-and-taiwan']) {
    await page.goto(path)
    await expect(page.locator('.atlas h1')).toBeVisible()
    for (const width of [320, 390, 768, 900, 1051, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }
})
test('catalogue errors preserve the essays and retry restores controls', async ({ page }) => {
  await page.route(
    '**/api/catalogue',
    (r) => r.fulfill({ status: 503, json: { message: 'Catalogue offline' } }),
    { times: 1 },
  )
  await page.goto('/atlas/iran')
  await expect(page.getByRole('alert')).toContainText('Catalogue offline')
  await expect(page.locator('.atlas-selection h3')).toHaveCount(6)
  await page.getByText('Try again').click()
  await expect(page.getByText('Poster unavailable')).toHaveCount(6)
  await page.goto('/atlas/unknown')
  await expect(page.locator('h1')).toHaveText('Region not found')
})
