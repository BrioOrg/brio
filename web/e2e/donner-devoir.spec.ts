import { randomUUID } from 'node:crypto'

import { expect, test, type BrowserContext } from '@playwright/test'

// ADR 0056 §2, §4 and §7 end to end: a teacher gives a library exercise to two classes from the
// one form, a 3e C student finds it in « À faire » and ticks it, and the tick survives a reload.

async function useSession(context: BrowserContext, baseURL: string | undefined, value: string) {
  await context.clearCookies()
  await context.addCookies([{ name: 'JSESSIONID', value, url: baseURL ?? '' }])
}

test('a teacher gives a library exercise to two classes and a student ticks it', async ({
  context,
  page,
  baseURL,
}) => {
  await useSession(context, baseURL, `e2e-enseignant-${randomUUID()}`)
  const titre = `Exercice à donner ${randomUUID().slice(0, 8)}`
  const saved = await context.request.post('/api/prof/bibliotheque', {
    data: {
      titre,
      niveauCode: '3e',
      matiereCode: 'mathematiques',
      block: { type: 'exercise', id: 'b1', exerciseType: 'mcq' },
    },
  })
  expect(saved.ok()).toBe(true)
  const { id } = (await saved.json()) as { id: string }

  // The library's « Donner » opens the form with the exercise chosen.
  await page.goto(`/prof/devoirs/nouveau?exercice=${id}`)
  await expect(page.getByLabel('Exercice de ma bibliothèque')).toHaveValue(id)
  await expect(page.getByLabel('Titre')).toHaveValue(titre)
  await page.getByLabel('4e A (4e)').check()
  await page.getByLabel('3e C (3e)').check()
  await page.getByLabel('À rendre le').fill(`${new Date().getFullYear() + 1}-01-08`)
  const [creation] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().endsWith('/api/prof/devoirs') && r.request().method() === 'POST'
    ),
    page.getByRole('button', { name: 'Donner aux 2 classes' }).click(),
  ])
  expect(creation.status()).toBe(201)
  expect(((await creation.json()) as { ids: string[] }).ids).toHaveLength(2)
  // Two homework: back to the list. `next dev` compiles that page on its first visit, which
  // takes longer than the default 5 s when the whole suite runs.
  await expect(page).toHaveURL(/\/prof\/devoirs$/, { timeout: 20_000 })

  await useSession(context, baseURL, 'e2e-eleve-3eC-noe')
  await page.goto('/ma-classe')
  const carte = page.getByRole('listitem').filter({ hasText: titre })
  await expect(carte).toContainText('À rendre le 8 janvier')
  const fait = carte.getByRole('checkbox', { name: 'Fait' })
  await expect(fait).not.toBeChecked()
  await fait.check()
  await expect(fait).toBeChecked()

  await page.reload()
  await expect(
    page.getByRole('listitem').filter({ hasText: titre }).getByRole('checkbox', { name: 'Fait' })
  ).toBeChecked()
})
