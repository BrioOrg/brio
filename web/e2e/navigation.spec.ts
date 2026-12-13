import { expect, test } from '@playwright/test'

// The student section navigation (#283): a horizontal home bar on desktop, the bottom bar on
// mobile. Both are in the page, one hidden by width, so a role query only finds the one shown.

test('the sections sit in a horizontal home bar on desktop', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'desktop layout')
  await page.goto('/')

  const nav = page.getByRole('navigation', { name: 'Navigation principale' })
  await expect(nav).toHaveCount(1)
  const box = await nav.boundingBox()
  expect(box?.width).toBeGreaterThan(box?.height ?? 0)
  await expect(page.getByRole('banner').getByRole('navigation')).toBeVisible()
  // A tab for a closed space is bottom-bar-only: on desktop, every section is a link.
  await expect(nav.getByRole('button')).toHaveCount(0)
  await expect(nav.getByRole('link', { name: 'Communauté' })).toHaveAttribute('href', '/communaute')

  await expect(nav.getByRole('link', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page')

  await nav.getByRole('link', { name: 'Ma classe' }).click()
  // next dev compiles the route on its first visit.
  await expect(page).toHaveURL('/ma-classe', { timeout: 20_000 })
  await expect(nav.getByRole('link', { name: 'Ma classe' })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('link', { name: 'Accueil' })).not.toHaveAttribute('aria-current')
})

test('Explorer links to the annales', async ({ page }) => {
  await page.goto('/explorer')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  const annales = page.getByRole('main').getByRole('link', { name: /Annales/ })
  await expect(annales).toHaveAttribute('href', '/annales')
  await annales.click()
  // next dev compiles the route on its first visit.
  await expect(page).toHaveURL('/annales', { timeout: 20_000 })
})

test('the top bar is reachable from the keyboard', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'desktop layout')
  await page.goto('/ma-classe')

  const nav = page.getByRole('navigation', { name: 'Navigation principale' })
  await nav.getByRole('link', { name: 'Accueil' }).focus()
  await page.keyboard.press('Tab')
  await expect(nav.getByRole('link', { name: 'Ma classe' })).toBeFocused()
})

test('the bottom bar is kept on mobile', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'mobile layout')
  await page.goto('/')

  const nav = page.getByRole('navigation', { name: 'Navigation principale' })
  await expect(nav).toHaveCount(1)
  const box = await nav.boundingBox()
  const viewport = page.viewportSize()
  // Pinned to the bottom edge, across the full width.
  expect(box?.width).toBe(viewport?.width)
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(viewport?.height ?? 0, 0)
  // The fake backend has the Communauté on: a real tab. Off is covered in Vitest.
  await expect(nav.getByRole('link', { name: 'Communauté' })).toHaveAttribute('href', '/communaute')
  await expect(nav.getByRole('link', { name: 'Profil' })).toHaveAttribute('href', '/profil')

  await nav.getByRole('link', { name: 'Ma classe' }).click()
  // next dev compiles the route on its first visit.
  await expect(page).toHaveURL('/ma-classe', { timeout: 20_000 })
  await expect(nav.getByRole('link', { name: 'Ma classe' })).toHaveAttribute('aria-current', 'page')
})
