import { expect, test } from '@playwright/test'

test('centrepiece, chapters, saved films and browser history', async ({ page }) => {
  await page.goto('/exhibitions/the-human-condition')
  await page.getByRole('link', { name: 'Good Will Hunting' }).press('Enter')
  await expect(page.locator('#centrepiece')).toBeFocused()
  await page.getByRole('button', { name: 'Save film: Good Will Hunting' }).click()
  await page.getByText('View film', { exact: true }).click()
  await expect(page.locator('h1')).toHaveText('Good Will Hunting')
  await expect(page.getByRole('button', { name: /Remove from saved/ })).toBeVisible()
  await page.goBack()
  await expect(page.locator('#centrepiece')).toBeInViewport()
  await page.getByRole('link', { name: /Becoming Yourself/ }).press('Enter')
  await expect(page.locator('#becoming')).toBeFocused()
  await page.getByRole('link', { name: /Udaan/ }).click()
  await expect(page.locator('h1')).toHaveText('Udaan')
  await page.getByText(/In exhibition 01/).click()
  await expect(page.locator('.work')).toHaveCount(8)
  await page.getByText(/Next · Love/).click()
  await expect(page.locator('#centrepiece h2')).toHaveText('Meri Pyaari Bindu')
})

test('chapter notes survive missing metadata and retry', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 660 })
  await page.route('**/api/exhibitions/beyond-the-frame', (route) => route.fulfill({ json: [] }), {
    times: 1,
  })
  await page.route(
    '**/api/films/335984',
    (route) => route.fulfill({ status: 502, json: { message: 'Catalogue offline' } }),
    { times: 1 },
  )
  await page.goto('/exhibitions/beyond-the-frame#colour')
  await expect(page.locator('#colour')).toBeInViewport()
  await expect(page.getByText('Catalogue offline')).toBeVisible()
  await expect(page.locator('.work p')).toHaveCount(7)
  await page.getByText('Try again').click()
  await expect(page.locator('.work button')).toHaveCount(7)
  await expect(page.getByText('Poster unavailable')).toHaveCount(9)
  await expect(page.locator('#colour h3')).toHaveText(['In the Mood for Love', 'Lootera', 'Fitoor'])
  await expect(page.locator('#closing h2')).toHaveText('The Fall')
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    expect(
      await page.locator('.work').evaluateAll((works) =>
        works.every((work) => {
          const note = work.querySelector('p')!.getBoundingClientRect()
          const bookmark = work.querySelector('button')!.getBoundingClientRect()
          const art = work.querySelector('.work-poster')!.getBoundingClientRect()
          const caption = work.querySelector('.work-link')!.getBoundingClientRect()
          return (
            note.top >= bookmark.bottom && (caption.left > art.right || caption.top >= art.bottom)
          )
        }),
      ),
    ).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

for (const [slug, chapter, film, title, feature] of [
  [
    'the-human-condition',
    'meaning',
    'Manchester by the Sea',
    'The Things We Cannot Leave Behind',
    'Good Will Hunting',
  ],
  [
    'love-loss',
    'meeting',
    'The Lunchbox',
    'Intimacy in the Absence of Presence',
    'Meri Pyaari Bindu',
  ],
] as const) {
  test('chapter, watchlist and return for ' + film, async ({ page }) => {
    await page.goto('/exhibitions/' + slug + '#' + chapter)
    await expect(page.locator('#centrepiece h2')).toHaveText(feature)
    const row = page.locator('#' + chapter + ' .work').filter({ hasText: title })
    await expect(page.locator('#' + chapter + ' .work')).toHaveCount(3)
    await row.getByRole('button', { name: 'Save film: ' + film }).click()
    await row.locator('.work-link').click()
    await expect(page.locator('.screening h1')).toHaveText(film)
    await expect(page.locator('.screening .save-full')).toHaveAccessibleName(
      'Remove from saved films: ' + film,
    )
    await page.getByText(/In exhibition 0/).click()
    await expect(page.locator('#centrepiece h2')).toHaveText(feature)
  })
}
