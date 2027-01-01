import { expect, test } from '@playwright/test'

// A history chapter (#588): the maps and the timeline it draws, and a question on a blank map.
// The reading mode: the whole chapter on one page.
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'brio_mode_chapitre', value: 'lecture', url: baseURL! }])
})

test('a student finds a city on a blank map', async ({ page }) => {
  await page.goto('/6e/histoire-geographie/les-mondes-celtes')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Les mondes celtes')
  await expect(page.locator('#carte-celtes').getByRole('img')).toBeVisible()
  await expect(page.locator('#carte-celtes').getByText('Massalia (grecque)')).toBeVisible()

  // The blank map shows letters, never the name the question asks for.
  const muette = page.locator('#carte-muette-celtes')
  await expect(muette.getByText('B', { exact: true })).toBeVisible()
  await expect(muette).not.toContainText('Massalia')

  const exercice = page.locator('#ex-sur-cette-carte-lettre-montre')
  await exercice.getByText('B', { exact: true }).click()
  await exercice.getByRole('button', { name: 'Vérifier' }).click()
  await expect(exercice).toContainText('Massalia est au bord de la Méditerranée')
})

test('maps, timelines, charts and pictures fit a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  for (const path of [
    '6e/histoire-geographie/alexandre-le-grand',
    '6e/histoire-geographie/vivre-avec-les-risques',
    '6e/histoire-geographie/les-grandes-metropoles-du-monde',
    '5e/histoire-geographie/les-rois-de-france',
    '5e/histoire-geographie/l-energie',
    '4e/histoire-geographie/la-revolution-francaise',
    '4e/histoire-geographie/l-afrique-de-l-ouest',
    '3e/histoire-geographie/la-premiere-guerre-mondiale',
    '3e/histoire-geographie/les-territoires-ultramarins',
  ]) {
    await page.goto(`/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    )
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
