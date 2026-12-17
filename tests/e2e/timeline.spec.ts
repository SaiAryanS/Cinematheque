import { expect, test } from '@playwright/test'
test('keyboard, scroll position, movements and direct era visits', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/lobby#directory')
  await page.getByRole('link', { name: 'Cinema Through Time' }).press('Enter')
  await page.getByText('Enter the timeline').click()
  const rail = page.locator('.time-rail')
  await expect(rail.locator('a')).toHaveCount(10)
  await rail.getByRole('link', { name: /1950/ }).press('Enter')
  await expect(page.locator('#horizons')).toBeFocused()
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href', '/timeline#horizons')
  await page.getByText('Next · 1960').click()
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href', '/timeline#rules')
  await page.locator('#reinvention').evaluate((e) => e.scrollIntoView())
  await expect(rail.locator('[aria-current]')).toHaveAttribute('href', '/timeline#reinvention')
  await page.locator('#reinvention .study-links a').click()
  await expect(page.locator('#study-korea')).toHaveAttribute('open', '')
  await page.goto('/timeline#origins')
  await page.reload()
  await expect(page.locator('#origins')).toBeInViewport()
})
test('shared saves, film details and museum connections', async ({ page }) => {
  await page.goto('/timeline#borders')
  await expect(
    page.locator('#borders .period-links a[href="/directors/christopher-nolan"]'),
  ).toHaveCount(1)
  await expect(
    page.locator('#borders .period-links a[href="/exhibitions/beyond-the-frame"]'),
  ).toHaveCount(2)
  await page.getByRole('button', { name: 'Save film: Interstellar' }).click()
  await page.locator('#borders h4').first().click()
  await expect(page.locator('.screening h1')).toHaveText('Interstellar')
  await expect(
    page.getByRole('button', { name: /Remove from saved films: Interstellar/ }),
  ).toBeVisible()
})
test('responsive layout, missing metadata, offline artwork and retry', async ({ page }) => {
  await page.route(
    '**/api/catalogue',
    (route) => route.fulfill({ status: 502, json: { message: 'Missing catalogue' } }),
    { times: 1 },
  )
  await page.goto('/timeline')
  await expect(page.getByRole('alert')).toContainText('Missing catalogue')
  await expect(page.locator('.landmarks h4')).toHaveCount(40)
  await page.getByText('Try again').click()
  await expect(page.getByText('Poster unavailable')).toHaveCount(40)
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 390, 740, 768, 1050, 1051, 1280, 1680]) {
    await page.setViewportSize({ width, height: 850 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    expect(
      await page
        .locator('.landmarks li')
        .evaluateAll((items) =>
          items.every(
            (item) =>
              item.scrollWidth <= item.clientWidth + 1 &&
              item.querySelector('.save')!.getBoundingClientRect().bottom <=
                item.querySelector('h4')!.getBoundingClientRect().top,
          ),
        ),
    ).toBe(true)
    await page.locator('#worlds').evaluate((el) => el.scrollIntoView())
    await expect(page.locator('.time-rail')).toBeInViewport()
    expect(
      await page.evaluate(
        () =>
          document.querySelector('#worlds')!.getBoundingClientRect().top >=
          document.querySelector('.time-rail')!.getBoundingClientRect().bottom - 1,
      ),
    ).toBe(true)
  }
})

test('expanded landmarks lead to their museum collections', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/timeline#independence')
  const entry = (id: number) =>
    page.locator('.landmarks li').filter({ has: page.locator('a[href="/films/' + id + '"]') })
  await expect(entry(578).locator('a[href="/directors/steven-spielberg"]')).toHaveCount(1)
  await expect(entry(693134).locator('a[href="/directors/denis-villeneuve"]')).toHaveCount(1)
  await expect(entry(693134).locator('a[href^="/exhibitions"]')).toHaveCount(0)
  await expect(entry(120467).locator('a[href="/exhibitions/beyond-the-frame"]')).toHaveCount(1)
  await entry(489).locator('.save').click()
  await entry(489).locator('h4').click()
  await expect(
    page.getByRole('button', { name: /Remove from saved films: Good Will Hunting/ }),
  ).toBeVisible()
  await page.goBack()
  await entry(489).locator('a[href$="#centrepiece"]').click()
  await expect(page.locator('#centrepiece')).toBeInViewport()
  await page.goto('/timeline#worlds')
  await entry(10315).locator('a[href="/directors/wes-anderson#essentials"]').click()
  await expect(page.locator('#essentials')).toBeFocused()
  await expect(page.locator('#essentials')).toBeInViewport()
})
