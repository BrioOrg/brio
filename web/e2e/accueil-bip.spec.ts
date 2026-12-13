import { test, expect } from '@playwright/test'

test('Bip fits the viewport and an express exercise opens its slide', async ({ page }, info) => {
  const mobile = info.project.name === 'mobile'
  const width = mobile ? 360 : 1360
  await page.setViewportSize({ width, height: 800 })
  await page.goto('/')
  await expect(page.getByTestId('role-badge')).toBeAttached()
  await expect(page.locator('.bip-hero img')).toHaveJSProperty('complete', true)
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  expect((await page.getByRole('banner').boundingBox())?.height).toBeLessThan(90)
  const cards = page.getByRole('region', { name: 'Exercices express' }).getByRole('link')
  await expect(cards).toHaveCount(3)
  const href = await cards.first().getAttribute('href')
  const id = new URL(href!, page.url()).searchParams.get('diapo')
  expect(id).toBeTruthy()
  await cards.first().click()
  await expect(page.locator('[data-diapo]:not([hidden])').first()).toHaveAttribute(
    'data-diapo',
    id!,
    { timeout: 30000 }
  )
})
