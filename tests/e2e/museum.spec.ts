import { test, expect, type Page } from '@playwright/test'
import { plannedRoutes } from '../../src/app/routes'

let problems: string[]
test.beforeEach(async ({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(response.url())
  })
})
test.afterEach(() => {
  expect(problems).toEqual([])
})

async function checkWidth(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  )
}

for (const [width, height] of [
  [320, 640],
  [390, 844],
  [768, 1024],
  [900, 768],
  [1280, 720],
  [1440, 900],
] as const) {
  test(`entrance at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('For the love of cinema.')
    await expect(page.getByRole('img')).toHaveJSProperty('naturalWidth', 1536)
    await checkWidth(page)
    const geometry = await page.evaluate(() => {
      const title = document.querySelector('h1')!
      return {
        height: title.offsetHeight,
        line: parseFloat(getComputedStyle(title).lineHeight),
        page: document.documentElement.scrollHeight,
      }
    })
    expect(Math.round(geometry.height / geometry.line)).toBe(2)
    if (width >= 1280) expect(geometry.page).toBeLessThanOrEqual(height + 1)
    await page.getByRole('button', { name: 'Menu' }).click()
    const guide = page.getByRole('dialog')
    await expect(guide).toBeVisible()
    expect(await guide.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    await expect(guide.getByText('Design system')).toHaveCount(0)
  })
}

test('skip, keyboard focus, modal dismissal and route history', async ({ page, browserName }) => {
  await page.goto('/')
  // WebKit on macOS uses Option-Tab for links when full keyboard access is off.
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await skip.waitFor({ state: 'attached' })
  await page.keyboard.press(tab)
  await expect(skip).toBeFocused()
  await expect(skip).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await page.keyboard.press(tab)
  const enter = page.getByRole('button', { name: 'Enter the museum' })
  await expect(enter).toBeFocused()
  const menu = page.getByRole('button', { name: 'Menu' })
  await menu.press('Enter')
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'The Director’s Room' })).toHaveAttribute(
    'href',
    '/directors',
  )
  await page.getByRole('link', { name: 'The Cinematic Atlas' }).press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page.getByRole('navigation', { name: 'Region directory' })).toBeVisible()
  await page.goBack()
  await expect(enter).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('reduced motion leaves the entrance still and frame controls usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const next = page.getByRole('button', { name: 'Next frame' })
  await next.focus()
  for (const title of ['The Projectionist', 'The Auditorium', 'The Spectator']) {
    await next.press('Enter')
    await expect(page.locator('figcaption')).toContainText(title)
    await expect(page.getByRole('img')).toHaveJSProperty('naturalWidth', 1536)
  }
  await page.getByRole('button', { name: 'Previous frame' }).press('Space')
  await expect(page.locator('figcaption')).toContainText('The Auditorium')
  await expect(page.locator('h1 span').first()).toHaveCSS('transform', 'none')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('auxiliary panels and attribution links', async ({ page }) => {
  await page.goto('/')
  for (const name of ['About', 'Credits']) {
    await page.getByRole('button', { name }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    for (const link of await page.getByRole('dialog').getByRole('link').all()) {
      const result = await page.request.get((await link.getAttribute('href'))!)
      expect(await result.text()).toContain('SIL Open Font License')
    }
    await page.getByRole('button', { name: 'Close' }).click()
  }
})

test('all planned routes and the fallback return visitors to the entrance', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const { path, title } of plannedRoutes) {
    await page.goto(path.replace(/:.+$/, 'example'))
    await expect(page.getByRole('heading')).toHaveText(title)
    await checkWidth(page)
  }
  await page.goto('/missing')
  await expect(page.getByRole('heading')).toHaveText('Page not found')
  await page.getByRole('link', { name: 'Return to the entrance' }).click()
  await expect(page).toHaveURL('/')
})

test('developer showcase, anchor links and motion replay', async ({ page }) => {
  await page.goto('/design-system')
  await expect(page.getByRole('heading', { name: 'Design system' })).toBeVisible()
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 720 })
    await checkWidth(page)
  }
  await page.getByText('Jump to motion').click()
  await expect(page).toHaveURL(/#motion$/)
  await page.getByRole('button', { name: 'Replay entrance' }).click()
  await expect(page.locator('[data-reveal-image]')).toHaveCSS('opacity', '1')
  await expect(page.getByRole('img')).toHaveJSProperty('naturalWidth', 1536)
})

test('changing the motion preference stops active gestures', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const action = page.getByRole('button', { name: 'Enter the museum' })
  await action.hover()
  await expect(action.locator('span')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 5, 0)')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(action.locator('span')).toHaveCSS('transform', 'none')
  await expect(page.locator('h1 span').first()).toHaveCSS('transform', 'none')
})

test('keyboard admission, single history entry and return', async ({ page }) => {
  await page.goto('/')
  const enter = page.getByRole('button', { name: 'Enter the museum' })
  await enter.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/lobby')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page.locator('h1')).toHaveText('Cinema is a way of seeing the world.')
  await page.goBack()
  await expect(enter).toBeVisible()
  await page.goForward()
  await page.getByRole('link', { name: 'Cinematheque home' }).click()
  await expect(enter).toBeVisible()
})

test('reduced motion admission and directory navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByText('Enter the museum').click()
  await expect(page).toHaveURL('/lobby')
  await expect(page.locator('.shutter')).toHaveCount(0)
  await page.getByRole('link', { name: 'Museum directory' }).click()
  await expect(page.locator('#directory')).toBeFocused()
  await expect(page.locator('#directory li')).toHaveCount(8)
  await page.reload()
  await expect(page.getByText('The Film Archive')).toBeInViewport()
  await page.getByText('Return to the entrance').click()
  await expect(page).toHaveURL('/')
})

test('gallery links, preview refresh and mobile layouts', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/lobby')
  await checkWidth(page)
  await page.getByText('Explore exhibitions').click()
  await expect(page.locator('#gallery')).toBeFocused()
  await page.getByRole('link', { name: 'Grand Lobby' }).click()
  await expect(page.locator('h1')).toBeInViewport()
  await page.getByText('Explore exhibitions').click()
  for (const title of [
    'The Human Condition',
    'Love, Loss & Everything in Between',
    'Beyond the Frame',
  ]) {
    await page.getByRole('link', { name: new RegExp(title) }).press('Enter')
    await expect(page.locator('h1')).toHaveText(title)
    await page.reload()
    await expect(page.getByText('Looking exercise')).toBeVisible()
    await checkWidth(page)
    await page.getByText('All exhibitions').click()
    await expect(page.getByRole('heading', { name: title })).toBeInViewport()
    await checkWidth(page)
  }
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('dialog').getByText('Grand Lobby').click()
  await expect(page).toHaveURL('/lobby')
})
