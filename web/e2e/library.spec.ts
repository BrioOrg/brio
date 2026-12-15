import { randomUUID } from 'node:crypto'
import { test, expect } from '@playwright/test'
test('keeps the complete teacher catalogue distinct from published student courses', async ({
  request,
}) => {
  const teacher = await request.get('/api/catalogue?enseignant=true')
  expect(teacher.ok()).toBe(true)
  expect(await teacher.json()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        niveauCode: '5e',
        matieres: expect.arrayContaining([
          expect.objectContaining({ matiereCode: 'francais' }),
          expect.objectContaining({ matiereCode: 'mathematiques' }),
        ]),
      }),
    ])
  )
  const student = await request.get('/api/catalogue')
  expect(student.ok()).toBe(true)
  expect(await student.json()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        niveauCode: '5e',
        matieres: [expect.objectContaining({ matiereCode: 'mathematiques' })],
      }),
    ])
  )
})

test('a teacher reuses a short answer and personalises the library', async ({
  context,
  baseURL,
  page,
}) => {
  test.setTimeout(90000)
  await context.clearCookies()
  await context.addCookies([
    { name: 'JSESSIONID', value: 'e2e-enseignant-' + randomUUID(), url: baseURL! },
  ])
  await page.goto('/prof/profil')
  const save = async () => {
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('Vos matières sont enregistrées.')).toBeVisible()
  }
  await page.getByLabel('Mathématiques').check()
  await save()
  await page.goto('/prof')
  const tab = page.getByRole('tab', { name: 'Exercices' })
  await tab.click()
  const subject = page.getByRole('combobox', { name: 'Matière', exact: true })
  await expect(subject).toHaveCount(0)
  await page.getByRole('button', { name: 'Nouvel exercice' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Titre').fill('Égalité')
  await form.getByLabel('Niveau').selectOption('5e')
  await expect(form.getByLabel('Matière')).toHaveValue('mathematiques')
  await form.getByLabel('Matière').selectOption('francais')
  await form.getByLabel('Format de l’exercice').selectOption('short-answer')
  await form
    .getByPlaceholder('La question posée à l’élève…')
    .fill('Quel est le pluriel de cheval ?')
  await form.getByPlaceholder('Ex. hypoténuse').fill('chevaux')
  await form.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Égalité', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Mes matières' }).click()
  await page.getByLabel('Français').check()
  await save()
  await page.goto('/prof')
  const search = page.getByRole('searchbox')
  await search.fill('egalite')
  await tab.click()
  await expect(search).toHaveValue('egalite')
  const toggle = page.getByRole('button', { name: 'Filtres', exact: true })
  if (await toggle.isVisible()) await toggle.click()
  await subject.selectOption('mathematiques')
  await expect(page.getByText('Aucun résultat pour ces filtres.')).toBeVisible()
  await subject.selectOption('francais')
  await expect(page.getByText('Égalité', { exact: true })).toBeVisible()
  await page.getByText('Plus', { exact: true }).click()
  await page.getByRole('button', { name: 'Dupliquer' }).click()
  await form.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(page.getByText('Copie de Égalité')).toBeVisible()
})

test('AI is a correction option and archived exercises leave the list', async ({
  context,
  baseURL,
  page,
}) => {
  await context.clearCookies()
  await context.addCookies([
    { name: 'JSESSIONID', value: 'e2e-enseignant-' + randomUUID(), url: baseURL! },
  ])
  await page.goto('/prof#exercices')
  await page.getByRole('button', { name: 'Nouvel exercice' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Titre').fill('Identifier les noms')
  await form.getByLabel('Niveau').selectOption('5e')
  await form.getByLabel('Matière').selectOption('francais')
  await form.getByLabel('Format de l’exercice').selectOption('written')
  await form.getByLabel('Mode de correction').selectOption('ia')
  await form.getByLabel('Énoncé', { exact: true }).fill('Relève le nom dans « Un chat dort. »')
  await form.getByLabel('Corrigé', { exact: true }).fill('Le nom est « chat ».')
  await form.getByLabel('Élément attendu 1').fill('chat')
  await form.getByRole('checkbox', { name: /J’ai vérifié/ }).check()
  await form.getByRole('button', { name: 'Enregistrer' }).click()
  const badge = page.getByRole('button', { name: 'Correction assistée par IA' })
  await badge.click()
  await expect(badge.getByText('Correction assistée par IA')).toBeVisible()
  await page.getByText('Plus', { exact: true }).click()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Archiver' }).click()
  await expect(page.getByText('Aucun exercice pour l’instant')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Aucun exercice pour l’instant')).toBeVisible()
})
