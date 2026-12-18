import { expect, test } from '@playwright/test'
import { regions, regionPath } from '../../src/features/atlas/regions'

test('lobby, keyboard map, gallery and directory return', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/lobby#directory')
  await page.getByRole('link', { name: 'The Cinematic Atlas' }).press('Enter')
  await page.getByText('Explore the Atlas', { exact: false }).click()
  const map = page.locator('.atlas-map')
  await expect(map.locator('a')).toHaveCount(12)
  await map.getByRole('link', { name: 'Japan' }).hover()
  await expect(page.locator('#chart-selection')).toContainText('Between Silence and Spectacle')
  await map.getByRole('link', { name: 'India' }).press('Enter')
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
  await page
    .locator('.atlas-selection li')
    .filter({ hasText: 'Mayabazar' })
    .locator('a[href="/timeline#horizons"]')
    .click()
  await expect(page.locator('#horizons')).toBeInViewport()
})
test('compact directory, regional deep links and responsive entries', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/atlas')
  await expect(page.locator('.atlas-map')).toBeVisible()
  await page.locator('.chart nav a').last().press('Enter')
  await expect(page.locator('.atlas h1')).toHaveText(regions[11].title)
  for (const region of regions) {
    await page.goto(regionPath(region.slug))
    await expect(page.locator('.atlas h1')).toHaveText(region.title)
    await expect(page.locator('.atlas-selection .save-full')).toHaveCount(
      region.slug === 'india' ? 7 : 6,
    )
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

test('all map links open at the top and restore the preview on Back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/atlas#regions')
  const map = page.locator('.atlas-map')
  for (const r of regions) {
    const link = map.getByRole('link', { name: r.name, exact: true })
    await link.focus()
    await expect(page.locator('#chart-selection h3')).toHaveText(r.title)
    const top = await map.evaluate((m) => m.getBoundingClientRect().top)
    await link.click()
    await expect(page).toHaveURL(new RegExp(regionPath(r.slug) + '$'))
    await expect(page.locator('.atlas h1')).toHaveText(r.title)
    expect(await page.evaluate(() => scrollY)).toBe(0)
    await page.goBack()
    await expect(page.locator('#chart-selection h3')).toHaveText(r.title)
    await expect
      .poll(async () => Math.abs((await map.evaluate((m) => m.getBoundingClientRect().top)) - top))
      .toBeLessThan(3)
  }
  await page.locator('#chart-selection a').click()
  await expect(page.locator('.atlas h1')).toHaveText(regions[11].title)
})
test('phone markers open on one tap', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  await page.goto('/atlas#regions')
  await page.locator('.atlas-map').getByRole('link', { name: 'Japan' }).tap()
  await expect(page.locator('.atlas h1')).toHaveText(regions[1].title)
  await page.close()
})
