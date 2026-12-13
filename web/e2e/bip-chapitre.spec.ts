import { expect, test } from '@playwright/test'

const path = '/5e/mathematiques/proportionnalite-pourcentages'
test('the overview jumps to the chosen lesson and the receipt tracks the taxi fare', async ({
  page,
}, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 360, height: 780 })
  await page.goto(path)
  const summary = page.getByRole('region', { name: 'Sommaire' })
  await summary.getByRole('button', { name: /Reconnaitre la proportionnalité/ }).click()
  await expect(page).toHaveURL(path + '?diapo=def-proportionnalite')
  await expect(page.locator('#def-proportionnalite')).toBeVisible()
  await page.goto(path + '?diapo=ex-taxi')
  const total = page.locator('#ex-taxi output')
  await expect(total).toHaveText('4,50 €')
  await page.getByRole('button', { name: 'Ajouter un kilomètre' }).click()
  await expect(total).toHaveText('6,00 €')
  await page.getByRole('button', { name: 'Retirer un kilomètre' }).click()
  await page.getByRole('button', { name: 'Retirer un kilomètre' }).click()
  await expect(total).toHaveText('3,00 €')
  await expect(page.getByRole('button', { name: 'Retirer un kilomètre' })).toBeDisabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()?.width
  )
  await page.getByRole('button', { name: 'Option A: Non', exact: true }).click()
  await page.getByRole('button', { name: 'Vérifier' }).click()
  await expect(page.getByRole('button', { name: 'Continuer' })).toBeVisible()
})
