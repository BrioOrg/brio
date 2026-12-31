import { expect, test, type Page } from '@playwright/test'

// The two history-geography tools of the Bibliothèque (ADR 0069).

async function openTool(page: Page, name: RegExp) {
  await page.goto('/explorer')
  await page
    .getByRole('region', { name: 'Les outils' })
    .getByRole('list', { name: 'Histoire-géographie' })
    .getByRole('link', { name })
    .click()
}

async function expectNoSideScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  )
  expect(extra).toBeLessThanOrEqual(0)
}

test('lays the Earth flat in another way and names a landmark', async ({ page }) => {
  await openTool(page, /Le planisphère/)
  await expect(page).toHaveURL('/explorer/planisphere', { timeout: 20_000 })
  await page.getByRole('button', { name: 'Peters' }).click()
  await expect(page.getByRole('img', { name: /projection Peters/ })).toBeVisible()

  const quiz = page.getByRole('region', { name: 'Le défi' })
  await quiz.getByRole('button', { name: 'Commencer le défi' }).click()
  // Four choices: at most three mistakes before the right one.
  for (let i = 0; i < 4; i++) {
    if (await quiz.getByText(/Bien vu/).isVisible()) break
    await quiz.getByRole('group').getByRole('button', { disabled: false }).first().click()
  }
  await expect(quiz.getByText(/Bien vu/)).toBeVisible()
  await expect(quiz.getByRole('button', { name: 'Question suivante' })).toBeFocused()
  await expectNoSideScroll(page)
})

test('finds the century of a year before Jesus Christ', async ({ page }) => {
  await openTool(page, /La frise du temps/)
  await expect(page).toHaveURL('/explorer/frise', { timeout: 20_000 })
  await page.getByRole('textbox', { name: 'Année' }).fill('323')
  await page
    .getByRole('group', { name: 'Année : avant ou après Jésus-Christ' })
    .getByRole('button', { name: 'av. J.-C.' })
    .click()
  const answer = page.getByRole('region', { name: 'Dans quel siècle ?' }).getByRole('status')
  await expect(answer).toContainText('siècle av. J.-C.')
  await expect(answer).toContainText('De 400 av. J.-C. à 301 av. J.-C.')
  await expectNoSideScroll(page)
})
