import { test, expect } from '@playwright/test'

test('directory, browse, sorting, pagination and history', async ({ page }) => {
  await page.goto('/lobby#directory')
  await page.getByRole('link', { name: 'The Film Archive' }).click()
  await expect(page.getByRole('heading', { name: 'The Film Archive.' })).toBeVisible()
  await expect(page.getByText(/Fixture mode/)).toBeVisible()
  await page.getByLabel('Genre').selectOption('18')
  await page.getByLabel('Original language').selectOption('fr')
  await page.getByLabel('Release year').selectOption('1964')
  await expect(page.locator('.record')).toHaveCount(1)
  await page.locator('.record').press('Enter')
  await expect(page.getByText('Directed by Ana Vallon')).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('Original language')).toHaveValue('fr')
  await page.getByText('Reset').click()
  await expect(page.getByLabel('Original language')).toHaveValue('')
  await page.getByLabel('Sort by').selectOption('oldest')
  await expect(page.locator('.record').first()).toContainText('The Camera Room')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Poster unavailable')).toBeVisible()
  await page.reload()
  await expect(page.locator('.record')).toHaveCount(4)
  await page.getByRole('button', { name: 'Previous' }).click()
  await expect(page.locator('.record')).toHaveCount(8)
})

test('debounced multilingual search, empty results and clear', async ({ page }) => {
  const queries: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/films?query=')) queries.push(request.url())
  })
  await page.goto('/films?view=search')
  const input = page.getByRole('searchbox')
  await input.fill('a')
  await input.fill('రైలు')
  await expect(page.locator('.record')).toHaveCount(1)
  expect(queries).toHaveLength(1)
  await expect(page.locator('.record')).toContainText('Until the Train Leaves')
  await input.fill('nothinglikethis')
  await expect(page.getByText(/No films/)).toBeVisible()
  await input.clear()
  await expect(page.getByText(/Enter a film title/)).toBeVisible()
})

test('save, refresh, remove and related navigation', async ({ page }) => {
  await page.goto('/films/1')
  await page.getByRole('button', { name: /Save film: The Last/ }).click()
  await page.reload()
  await expect(page.getByText('Remove from saved')).toBeVisible()
  await page.getByRole('link', { name: 'Film Archive' }).click()
  await page.getByText('Saved (1)').click()
  await expect(page.locator('.record')).toHaveCount(1)
  await page.getByRole('button', { name: /Remove from saved/ }).click()
  await page.reload()
  await expect(page.getByText(/Save films with/)).toBeVisible()
  await page.goto('/films/12')
  await expect(page.getByText('Poster unavailable')).toBeVisible()
  await page.locator('.record').first().click()
  await expect(page.locator('h1')).toHaveText('The Last Screening')
})

test('retry an upstream error without silently substituting data', async ({ page }) => {
  await page.route('**/api/films', (route) =>
    route.fulfill({ status: 429, json: { code: 'rate_limit', message: 'Please wait.' } }),
  )
  await page.goto('/films')
  await expect(page.getByRole('alert')).toContainText('Please wait.')
  await expect(page.locator('.record')).toHaveCount(0)
  await page.unroute('**/api/films')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('.record')).toHaveCount(8)
})

test('screening and archive stay inside narrow viewports', async ({ page }) => {
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 760 })
    for (const path of ['/films', '/films/3']) {
      await page.goto(path)
      await page.locator('.record').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }
})

test('mocked live response shows rating and opt-in external trailer', async ({ page }) => {
  await page.route('**/api/status', (route) =>
    route.fulfill({ json: { mode: 'live', configured: true } }),
  )
  await page.route('**/api/films/1', async (route) => {
    const data = await (await route.fetch()).json()
    await route.fulfill({
      json: {
        ...data,
        rating: 7.5,
        votes: 31,
        trailers: [{ site: 'YouTube', official: true, key: '12345678901' }],
      },
    })
  })
  await page.goto('/films/1')
  await expect(page.getByText('TMDB audience rating')).toBeVisible()
  await expect(page.getByRole('link', { name: /Watch trailer/ })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=12345678901',
  )
  await expect(page.locator('iframe')).toHaveCount(0)
})

test('failed artwork uses a stable fallback and leaves links operable', async ({ page }) => {
  await page.route('**/spectator.avif', (route) => route.abort())
  await page.goto('/films')
  const first = page.locator('.record').first()
  await expect(first).toContainText('Poster unavailable')
  await first.click()
  await expect(page.locator('h1')).toHaveText('The Last Screening')
})

test('native archive controls share focus, alignment and keyboard clear', async ({
  page,
  browserName,
}) => {
  await page.goto('/films')
  const selects = page.locator('.film-filters select')
  await expect(selects).toHaveCount(4)
  for (const [width, rows] of [
    [1440, 1],
    [768, 2],
    [390, 4],
  ] as const) {
    await page.setViewportSize({ width, height: 850 })
    const positions = await selects.evaluateAll((nodes) =>
      nodes.map((n) => n.getBoundingClientRect().top),
    )
    expect(new Set(positions).size).toBe(rows)
    for (const select of await selects.all()) {
      await expect(select).toHaveCSS('appearance', 'none')
      await expect(select).toHaveCSS('height', '48px')
      await expect(select).toHaveCSS('border-radius', '0px')
    }
  }
  await selects.first().focus()
  await expect(selects.first()).toHaveCSS('border-bottom-width', '3px')
  await page.getByText('Search titles').click()
  const input = page.getByRole('searchbox')
  const wrapper = page.locator('.title-search span')
  await expect(wrapper).toHaveCSS('border-bottom-width', '1px')
  await page.getByText('Saved (0)').focus()
  await page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
  )
  await expect(input).toBeFocused()
  await expect(wrapper).toHaveCSS('border-bottom-width', '3px')
  await expect(input).toHaveCSS('outline-style', 'none')
  await input.fill('City')
  await expect(page.locator('.record')).toHaveCount(1)
  await page.getByRole('button', { name: 'Clear search' }).press('Enter')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('')
  await expect(page).toHaveURL('/films?view=search')
})

test('only the large panorama requests original and recovers if it fails', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 950 })
  await page.route('**/api/status', (r) => r.fulfill({ json: { mode: 'live', configured: true } }))
  await page.route('**/api/catalogue', (r) =>
    r.fulfill({
      json: {
        genres: [],
        languages: [],
        images: {
          base: 'https://image.tmdb.org/t/p/',
          backdrops: ['w780', 'w1280', 'original'],
          posters: ['w342', 'w500', 'w780'],
        },
      },
    }),
  )
  await page.route('**/api/films/1', async (route) => {
    const data = await (await route.fetch()).json()
    await route.fulfill({
      json: {
        ...data,
        poster: { path: '/cover.jpg' },
        backdrop: { path: '/wide.jpg' },
        related: [],
      },
    })
  })
  const requests: string[] = []
  await page.route('https://image.tmdb.org/**', (route) => {
    const url = route.request().url()
    requests.push(url)
    if (url.includes('/original/')) return route.abort()
    return route.fulfill({ path: 'src/assets/studio.avif', contentType: 'image/avif' })
  })
  await page.goto('/films/1')
  await expect(page.locator('.film-scene img')).toHaveJSProperty('complete', true)
  await expect.poll(() => requests.some((url) => url.endsWith('/w1280/wide.jpg'))).toBe(true)
  expect(requests.some((url) => url.endsWith('/original/wide.jpg'))).toBe(true)
  expect(requests.some((url) => url.endsWith('/w500/cover.jpg'))).toBe(true)
  expect(requests.some((url) => url.endsWith('/original/cover.jpg'))).toBe(false)
})
