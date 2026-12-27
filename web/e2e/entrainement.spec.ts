import { randomUUID } from 'node:crypto'

import { expect, test } from '@playwright/test'

// « S'entraîner » (ADR 0057): subject, chapter, then its exercises one by one.
const PYTHAGORE = '/entrainement/3e/mathematiques/theoreme-de-pythagore'

test.beforeEach(async ({ context, baseURL }) => {
  // Results are kept per session by the fake backend.
  await context.addCookies([
    { name: 'JSESSIONID', value: `e2e-serie-${randomUUID()}`, url: baseURL ?? '' },
  ])
})

test('goes from the navigation to a chapter that mixes Brio and course exercises', async ({
  page,
}) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'S’entraîner' })
    .click()
  await expect(page).toHaveURL('/entrainement', { timeout: 20_000 })
  await page.getByRole('link', { name: /^Mathématiques/ }).click()
  await page.locator('a[href="/entrainement/5e/mathematiques"]').click()
  await expect(page).toHaveURL('/entrainement/5e/mathematiques', { timeout: 20_000 })
  const chapitre = page.getByRole('link', { name: /Développer, factoriser/ })
  await expect(chapitre).toContainText(/\d+ exercices/)
  await expect(chapitre).toContainText('Brio')
  await chapitre.click()

  await expect(page.getByRole('heading', { name: 'Les exercices Brio' })).toBeVisible({
    timeout: 20_000,
  })
  await expect(page.getByRole('link', { name: /Le périmètre du jardin/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Les exercices du cours' })).toBeVisible()
})

test('keeps what a series solved, and the next series leaves it out', async ({ page }) => {
  await page.goto(PYTHAGORE)
  // By role: while the page streams in, React briefly keeps a hidden copy of it, which getByText
  // would match too.
  const serie = page.getByRole('complementary', { name: 'En série' })
  const total = Number(
    (await serie.getByText(/^\d+ exercices, l’un après l’autre$/).innerText()).match(/\d+/)?.[0]
  )
  await page
    .getByRole('link', { name: /hypoténuse/ })
    .first()
    .click()
  await expect(page).toHaveURL(/\/serie\?exercice=/, { timeout: 20_000 })
  await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toHaveCount(0)

  // The QCM on the hypotenuse of RST: a wrong answer, then the right one.
  await page.goto(`${PYTHAGORE}/serie?exercice=ex-reconnaitre-hypotenuse`)
  await page.getByRole('button', { name: /RS/ }).first().click()
  await page.getByRole('button', { name: 'Vérifier' }).click()
  await expect(page.getByRole('button', { name: 'Exercice suivant' })).toBeVisible()
  await page.getByRole('button', { name: 'Réessayer' }).click()
  await page.getByRole('button', { name: /RT/ }).first().click()
  await page.getByRole('button', { name: 'Vérifier' }).click()
  await expect(page.getByText('Bien vu !')).toBeVisible()

  await page.getByRole('link', { name: 'Quitter la série' }).click()
  await expect(page).toHaveURL(PYTHAGORE)
  await expect(page.getByText(`1 réussi sur ${total}`)).toBeVisible()
  await page.getByRole('link', { name: 'Continuer la série' }).click()
  await expect(page.getByText(`Exercice 1 sur ${total - 1}`)).toBeAttached({ timeout: 20_000 })
})
