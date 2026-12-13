import { expect, test, type Page } from '@playwright/test'

// #488: a teacher who opens the Bibliothèque keeps the teacher navigation. Before, they were handed
// the student one, whose Accueil (and wordmark) led to /, which sends every non-student back to
// /explorer: the click did nothing and the teacher was stuck there.
// Both bars are in the page, one hidden by width, so a role query only finds the one shown.

const NAV = "Navigation de l'espace enseignant"

/** next dev's overlay button sits over the bottom bar's first tab on a phone; production has none. */
async function sansOverlayDev(page: Page) {
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
}

test.beforeEach(async ({ context, baseURL }) => {
  await context.clearCookies()
  await context.addCookies([{ name: 'JSESSIONID', value: 'e2e-enseignant', url: baseURL ?? '' }])
})

test('from the Bibliothèque, Mes cours leads back to the teacher space', async ({ page }) => {
  await page.goto('/prof')
  await sansOverlayDev(page)
  const nav = page.getByRole('navigation', { name: NAV })
  await nav.getByRole('link', { name: 'Bibliothèque' }).click()
  // next dev compiles the route on its first visit.
  await expect(page).toHaveURL('/explorer', { timeout: 20_000 })
  await expect(page.getByRole('heading', { level: 1, name: 'Bibliothèque' })).toBeVisible()

  await expect(nav.getByRole('link', { name: 'Bibliothèque' })).toHaveAttribute(
    'aria-current',
    'page'
  )
  await expect(page.getByRole('link', { name: 'Accueil' })).toHaveCount(0)
  await expect(page.getByText('Espace enseignant', { exact: true })).toBeVisible()

  await nav.getByRole('link', { name: 'Mes cours' }).click()
  await expect(page).toHaveURL('/prof', { timeout: 20_000 })
  await expect(nav.getByRole('link', { name: 'Mes cours' })).toHaveAttribute('aria-current', 'page')
})

test('from the Bibliothèque, the wordmark leads back to the teacher space', async ({ page }) => {
  await page.goto('/explorer')
  await sansOverlayDev(page)
  await page.getByRole('link', { name: 'brio — espace enseignant' }).click()
  await expect(page).toHaveURL('/prof', { timeout: 20_000 })
})
