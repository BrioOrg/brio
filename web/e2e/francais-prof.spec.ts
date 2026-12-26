import { randomUUID } from 'node:crypto'

import { expect, test, type BrowserContext } from '@playwright/test'

// Epic #515, lots 3.2, 3.3 and 3.5: a French teacher starts from a French template, writes a French
// exercise in the library, gives it as homework, and a student answers it.

async function useSession(context: BrowserContext, baseURL: string | undefined, value: string) {
  await context.clearCookies()
  await context.addCookies([{ name: 'JSESSIONID', value, url: baseURL ?? '' }])
}

test('a French exercise goes from the library to a homework a student answers', async ({
  context,
  page,
  baseURL,
}) => {
  test.setTimeout(90_000)
  await useSession(context, baseURL, `e2e-enseignant-${randomUUID()}`)
  const titre = `Au pluriel ${randomUUID().slice(0, 8)}`

  await page.goto('/prof#exercices')
  await page.getByRole('button', { name: 'Nouvel exercice' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Titre').fill(titre)
  await form.getByLabel('Niveau').selectOption('5e')
  await form.getByLabel('Matière').selectOption('francais')
  const format = form.getByLabel('Format de l’exercice')
  // A text nobody but its author reads is not something to assign.
  await expect(format.getByRole('option', { name: 'Texte à écrire' })).toHaveCount(0)
  await format.selectOption({ label: 'Phrase à transformer' })
  await form.getByPlaceholder('La question posée à l’élève…').fill('Mets la phrase au pluriel.')
  await form.getByLabel('Phrase de départ').fill('Le loup dort.')
  await form.getByLabel('Phrases acceptées').fill('Les loups dorment.')
  await form.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText(titre, { exact: true })).toBeVisible()
  const items = (await (await context.request.get('/api/prof/bibliotheque')).json()) as {
    id: string
  }[]

  await page.goto(`/prof/devoirs/nouveau?exercice=${items[0].id}`)
  await expect(page.getByLabel('Titre')).toHaveValue(titre)
  await page.getByLabel('3e C (3e)').check()
  await page.getByLabel('À rendre le').fill(`${new Date().getFullYear() + 1}-01-08`)
  const [creation] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().endsWith('/api/prof/devoirs') && r.request().method() === 'POST'
    ),
    page.getByRole('button', { name: /^Donner/ }).click(),
  ])
  expect(creation.status()).toBe(201)

  await useSession(context, baseURL, 'e2e-eleve-3eC-noe')
  await page.goto('/ma-classe')
  await page.getByRole('listitem').filter({ hasText: titre }).getByRole('link').first().click()
  await page.getByRole('button', { name: 'Suivant' }).click({ timeout: 20_000 })
  await expect(page.getByText('Le loup dort.')).toBeVisible()
  await expect(page.locator('body')).not.toContainText('Les loups dorment.')
  await page.getByLabel('Ta phrase').fill('Les loups dort.')
  await page.getByRole('button', { name: 'Vérifier' }).click()
  await expect(page.getByText('dort. (à corriger)')).toBeVisible()
  await page.getByRole('button', { name: 'Réessayer' }).click()
  await page.getByLabel('Ta phrase').fill('Les loups dorment.')
  await page.getByRole('button', { name: 'Vérifier' }).click()
  await expect(page.getByText('Bien vu !')).toBeVisible()
})

test('a French course offers French templates, another subject its own', async ({
  context,
  page,
  baseURL,
}) => {
  await useSession(context, baseURL, `e2e-enseignant-${randomUUID()}`)
  await page.goto('/prof')
  await page
    .getByRole('button', { name: /Nouveau cours|Créer un cours/ })
    .first()
    .click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Niveau').selectOption('5e')
  await dialog.getByLabel('Matière').selectOption('mathematiques')
  await dialog.getByRole('radio', { name: /Fiche méthode/ }).check()
  await dialog.getByLabel('Matière').selectOption('francais')
  await expect(dialog.getByRole('radio', { name: /Leçon de langue/ })).toBeChecked()
  await expect(dialog.getByRole('radio', { name: /Fiche méthode/ })).toHaveCount(0)
  await dialog.getByRole('radio', { name: /Étude d’un texte/ }).check()
  await dialog.getByLabel('Titre du cours').fill('Le loup et l’agneau')
  const [creation] = await Promise.all([
    page.waitForRequest((r) => r.url().endsWith('/api/prof/cours') && r.method() === 'POST'),
    dialog.getByRole('button', { name: 'Créer le cours' }).click(),
  ])
  const { content } = creation.postDataJSON() as { content: { sections: { title: string }[] } }
  expect(content.sections.map((s) => s.title)).toEqual([
    'Lire le texte',
    'Comprendre',
    'Analyser',
    'Écrire',
  ])
})
