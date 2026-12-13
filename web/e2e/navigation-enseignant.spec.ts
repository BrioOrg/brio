import { expect, test, type Page } from '@playwright/test'

// The teacher section navigation (#286), like the student one (#283): a horizontal top bar on
// desktop, the bottom bar on mobile. Both are in the page, one hidden by width, so a role
// query only finds the one shown. The fake backend has no teacher data (/api/prof/** is a
// 404): the pages show their error, the navigation is all this spec looks at.
//
// #488: a teacher who opens the Bibliothèque keeps this navigation. Before, they were handed the
// student one, whose Accueil (and wordmark) led to /, which sends every non-student back to
// /explorer: the click did nothing and the teacher was stuck there.

const NAV = "Navigation de l'espace enseignant"

/** next dev's overlay button sits over the bottom bar's first tab on a phone; production has none. */
async function sansOverlayDev(page: Page) {
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
}

test.beforeEach(async ({ context, baseURL }) => {
  await context.clearCookies()
  await context.addCookies([{ name: 'JSESSIONID', value: 'e2e-enseignant', url: baseURL ?? '' }])
})

test('the teacher sections sit in a horizontal top bar on desktop', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'desktop layout')
  await page.goto('/prof')

  const nav = page.getByRole('navigation', { name: NAV })
  await expect(nav).toHaveCount(1)
  const box = await nav.boundingBox()
  expect(box?.width).toBeGreaterThan(box?.height ?? 0)
  await expect(page.getByRole('banner').getByRole('navigation', { name: NAV })).toBeVisible()

  await expect(nav.getByRole('link', { name: 'Mes ressources' })).toHaveAttribute(
    'aria-current',
    'page'
  )

  await nav.getByRole('link', { name: 'Mes classes' }).click()
  // next dev compiles the route on its first visit.
  await expect(page).toHaveURL('/prof/classes', { timeout: 20_000 })
  await expect(nav.getByRole('link', { name: 'Mes classes' })).toHaveAttribute(
    'aria-current',
    'page'
  )
  await expect(nav.getByRole('link', { name: 'Mes ressources' })).not.toHaveAttribute(
    'aria-current'
  )
})

test('the teacher sections are in a bottom bar on mobile', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'mobile layout')
  await page.goto('/prof')

  const nav = page.getByRole('navigation', { name: NAV })
  await expect(nav).toHaveCount(1)
  const box = await nav.boundingBox()
  const viewport = page.viewportSize()
  // Pinned to the bottom edge, across the full width.
  expect(box?.width).toBe(viewport?.width)
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(viewport?.height ?? 0, 0)
  await expect(nav.getByRole('link')).toHaveCount(6)
  await expect(nav.getByRole('button')).toHaveCount(0)

  await nav.getByRole('link', { name: 'Signalements du salon' }).click()
  // next dev compiles the route on its first visit.
  await expect(page).toHaveURL('/prof/signalements-salon', { timeout: 20_000 })
  await expect(nav.getByRole('link', { name: 'Signalements du salon' })).toHaveAttribute(
    'aria-current',
    'page'
  )
  await expect(nav.getByRole('link', { name: 'Signalements', exact: true })).not.toHaveAttribute(
    'aria-current'
  )
})

test('from the Bibliothèque, Mes ressources leads back to the teacher space', async ({ page }) => {
  await page.goto('/prof')
  await sansOverlayDev(page)
  const nav = page.getByRole('navigation', { name: NAV })
  await nav.getByRole('link', { name: 'Bibliothèque', exact: true }).click()
  // next dev compiles the route on its first visit.
  await expect(page).toHaveURL('/explorer', { timeout: 20_000 })
  await expect(page.getByRole('heading', { level: 1, name: 'Bibliothèque' })).toBeVisible()

  await expect(nav.getByRole('link', { name: 'Bibliothèque', exact: true })).toHaveAttribute(
    'aria-current',
    'page'
  )
  await expect(page.getByRole('link', { name: 'Accueil' })).toHaveCount(0)
  await expect(page.getByText('Espace enseignant', { exact: true })).toBeVisible()

  await nav.getByRole('link', { name: 'Mes ressources' }).click()
  await expect(page).toHaveURL('/prof', { timeout: 20_000 })
  await expect(nav.getByRole('link', { name: 'Mes ressources' })).toHaveAttribute(
    'aria-current',
    'page'
  )
})

test('from the Bibliothèque, the wordmark leads back to the teacher space', async ({ page }) => {
  await page.goto('/explorer')
  await sansOverlayDev(page)
  await page.getByRole('link', { name: 'brio — espace enseignant' }).click()
  await expect(page).toHaveURL('/prof', { timeout: 20_000 })
})
