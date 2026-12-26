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

test('a student writes a pronoun, then transforms a sentence word by word', async ({ page }) => {
  await page.goto('/6e/francais/cod-ou-attribut')
  const phrase = page.locator('#phrase-accord')
  await expect(phrase).toContainText('attribut du sujet')
  await expect(phrase.getByRole('list', { name: 'Accords' })).toContainText('jalouses')

  const pronom = page.locator('#ex-pronom-attribut')
  await pronom.getByLabel('Trou 1').fill('les')
  await pronom.getByRole('button', { name: 'Vérifier' }).click()
  await expect(pronom.getByText('Ce qui est barré est à corriger.')).toBeVisible()
  await expect(pronom).not.toContainText('Elles le sont')
  await pronom.getByRole('button', { name: 'Réessayer' }).click()
  await pronom.getByLabel('Trou 1').fill('le')
  await pronom.getByRole('button', { name: 'Vérifier' }).click()
  await expect(pronom.getByText('Bien vu !')).toBeVisible()

  const phrases = page.locator('#ex-remplacer-sujet')
  await phrases.getByLabel('Ta phrase').fill('Les sœurs sont jalouse et cachent un miroir.')
  await phrases.getByLabel('Ta phrase').press('Enter')
  await expect(phrases.getByText('jalouse (à corriger)')).toBeVisible()
  await expect(phrases.getByText('(à corriger)')).toHaveCount(1)
  await phrases.getByRole('button', { name: 'Réessayer' }).click()
  await phrases.getByLabel('Ta phrase').fill('Les sœurs sont jalouses et cachent un miroir')
  await phrases.getByLabel('Ta phrase').press('Enter')
  await expect(phrases.getByText('Bien vu !')).toBeVisible()
})

test('a student writes a text, rereads it with the list and compares it with an example', async ({
  page,
}) => {
  await page.goto('/6e/francais/raconter')
  const tache = page.locator('#ex-raconter')
  const zone = tache.getByLabel('Ton texte')
  await zone.fill('Lou marchait seule. Soudain, un mur glissa.')
  await expect(tache.getByText('7 mots')).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => Object.values(sessionStorage).join()))
    .toContain('un mur glissa')
  await page.reload()
  await expect(zone).toHaveValue('Lou marchait seule. Soudain, un mur glissa.')

  await expect(tache.getByText('Sami chercha partout.')).toHaveCount(0)
  await tache.getByRole('button', { name: 'J’ai fini, je me relis' }).click()
  await tache.getByRole('checkbox', { name: /Un événement vient tout changer/ }).check()
  await tache.getByRole('button', { name: 'Voir un exemple' }).click()
  await expect(tache.getByText('Sami chercha partout.')).toBeVisible()
})

test('a student sees the picture, then opens it from a question', async ({ page }) => {
  await page.goto('/6e/francais/documents-et-images')
  const image = page.locator('#image-vague').getByRole('img')
  await image.scrollIntoViewIfNeeded()
  await expect
    .poll(() => image.evaluate((e) => (e as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(1000)

  await page.getByRole('button', { name: 'Voir l’image' }).first().click()
  await expect(page.getByRole('dialog', { name: 'L’image' }).getByRole('img')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})
