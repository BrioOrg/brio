import { expect, test } from '@playwright/test'

// The French pilot chapter (#527): a text to study, questions that open it, words to pick.
// The reading mode: the whole chapter on one page.
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'brio_mode_chapitre', value: 'lecture', url: baseURL! }])
})

test('a student reads the text, opens it from a question and picks a word', async ({ page }) => {
  await page.goto('/6e/francais/monstres')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Rencontrer des monstres')

  const texte = page.locator('#texte-rencontre')
  await texte.getByRole('button', { name: 'ingrat', exact: true }).click()
  await expect(texte.getByRole('status').getByText('qui oublie le bien')).toBeVisible()

  const exercice = page.locator('#ex-mot-horrible')
  await page.getByRole('button', { name: 'Voir le texte (paragraphe 1)' }).first().click()
  await expect(page.getByRole('dialog')).toContainText('cueillit une branche')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()

  await exercice.getByRole('button', { name: 'grand', exact: true }).click()
  await exercice.getByRole('button', { name: 'Vérifier' }).click()
  await expect(exercice.getByText('Un mot barré est en trop.')).toBeVisible()
  await expect(exercice).not.toContainText('elle inspire l’horreur')
})

test('the chapter fits a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/6e/francais/monstres')
  await expect(page.locator('#texte-souper')).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  )
  expect(overflow).toBeLessThanOrEqual(0)
})
