import { expect, test } from '@playwright/test'

test('opens the simulator from mathematics tools and runs an urn experiment', async ({ page }) => {
  await page.goto('/explorer')
  const tools = page.getByRole('region', { name: 'Les outils' })
  const maths = tools.getByRole('list', { name: 'Mathématiques' })
  await maths.getByRole('link', { name: /Simulateur de probabilités/ }).click()

  // The first visit compiles this large route in next dev, as for the other reading routes.
  await expect(page).toHaveURL('/explorer/probabilites', { timeout: 20_000 })
  await expect(
    page.getByRole('heading', { name: 'Simulateur de probabilités', level: 1 })
  ).toBeVisible()
  await page.getByText('Urne', { exact: true }).click()
  await expect(page.getByRole('row', { name: /Rouge/ })).toContainText(/60\s*%/)
  const result = page.getByRole('main').getByRole('status')

  await page.getByRole('button', { name: 'Lancer une fois' }).click()
  await expect(result).toHaveText(/^1 essai/)
  await page.getByRole('button', { name: 'Lancer 10 essais' }).click()
  await expect(result).toHaveText('11 essais')

  await page.getByRole('button', { name: 'Remettre à zéro' }).click()
  await expect(result).toHaveText('0 essai')
})

test('follows an event of a loaded die until its frequency settles', async ({ page }) => {
  await page.goto('/explorer/probabilites')
  await page.getByRole('button', { name: 'Truqué' }).click()
  await page.getByRole('button', { name: 'Nombre pair' }).click()
  await expect(page.getByText('Probabilité de E').locator('..')).toContainText('5/8')

  await page.getByRole('button', { name: /Lancer 1\s000 essais/ }).click()
  await expect(page.getByRole('img', { name: /Après 1\s000 essais/ })).toBeVisible()
})
