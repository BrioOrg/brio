import { expect, test, type Locator, type Page } from '@playwright/test'

// The annales in the main navigation (#395, PL-5, ADR 0047): through « S'entraîner » (ADR 0057),
// one click on desktop or one tap on mobile away from every screen of the student shell. Both navigations are in the page, one hidden
// by width, so a role query only finds the one shown.
// The fake backend does not serve /api/annales: the page shows its error, its title stays.

const NAV = 'Navigation principale'

/**
 * Screens of the student shell the entry must be one click away from (criteria 1 and 2).
 * A catalogue chapter in reading mode also exercises the reader's navigation.
 */
const CHAPITRE = '/3e/mathematiques/theoreme-de-pythagore'
const ECRANS = ['/', '/ma-classe', '/explorer', '/profil', '/parametres', CHAPITRE]

/** Opens a screen; a chapter in reading mode, where the navigations are shown (criterion 9). */
async function ouvrir(page: Page, ecran: string, baseURL: string | undefined) {
  if (ecran === CHAPITRE) {
    await page
      .context()
      .addCookies([{ name: 'brio_mode_chapitre', value: 'lecture', url: baseURL ?? '' }])
  }
  await page.goto(ecran)
}

function navigation(page: Page): Locator {
  return page.getByRole('navigation', { name: NAV })
}

async function expectAnnales(page: Page) {
  // next dev compiles the route on its first visit.
  await expect(page).toHaveURL('/annales', { timeout: 20_000 })
  await expect(page.getByRole('heading', { level: 1, name: 'Annales' })).toBeVisible()
}

async function expectCible44(element: Locator) {
  const box = await element.boundingBox()
  expect(box?.width).toBeGreaterThanOrEqual(44)
  expect(box?.height).toBeGreaterThanOrEqual(44)
}

test.describe('desktop', () => {
  for (const ecran of ECRANS) {
    // critère 1
    test(`the top bar leads to the annales from ${ecran}`, async ({ page, baseURL }, testInfo) => {
      test.skip(testInfo.project.name === 'mobile', 'desktop layout')
      await ouvrir(page, ecran, baseURL)
      await navigation(page).getByRole('link', { name: 'S’entraîner' }).click()
      await expect(page).toHaveURL('/entrainement', { timeout: 20_000 })
      await page.getByRole('link', { name: /Les annales/ }).click()
      await expectAnnales(page)
    })
  }
})

test.describe('mobile', () => {
  for (const ecran of ECRANS) {
    // critère 2
    test(`the bottom bar leads to the annales from ${ecran}`, async ({
      page,
      baseURL,
    }, testInfo) => {
      test.skip(testInfo.project.name !== 'mobile', 'mobile layout')
      await ouvrir(page, ecran, baseURL)
      await navigation(page).getByRole('link', { name: 'S’entraîner' }).tap()
      await expect(page).toHaveURL('/entrainement', { timeout: 20_000 })
      await page.getByRole('link', { name: /Les annales/ }).tap()
      await expectAnnales(page)
    })
  }

  // critère 2 : a named link (never a disabled button), reachable by keyboard, 44 × 44 at least,
  // like every other space of the bar, and the six spaces fit the screen.
  test('the S’entraîner entry is a link with a 44 px touch target', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'mobile layout')
    await page.goto('/')
    const nav = navigation(page)
    const entree = nav.getByRole('link', { name: 'S’entraîner' })
    await expect(entree).toHaveCount(1)
    await expect(entree).toHaveAttribute('href', '/entrainement')
    await expect(nav.getByRole('button', { name: /S’entraîner/ })).toHaveCount(0)

    await entree.focus()
    await expect(entree).toBeFocused()

    const cibles = [
      ...(await nav.getByRole('link').all()),
      ...(await nav.getByRole('button').all()),
    ]
    expect(cibles).toHaveLength(6)
    for (const cible of cibles) await expectCible44(cible)

    const deborde = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    )
    expect(deborde).toBe(false)
  })

  // Side effect of the 44 px target (plan B1 §7): the teacher bar uses the same component.
  test('the teacher bottom bar has 44 px touch targets too', async ({
    page,
    context,
    baseURL,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'mobile layout')
    await context.clearCookies()
    await context.addCookies([{ name: 'JSESSIONID', value: 'e2e-enseignant', url: baseURL ?? '' }])
    await page.goto('/prof')

    const nav = page.getByRole('navigation', { name: "Navigation de l'espace enseignant" })
    await expect(nav.getByRole('link')).toHaveCount(6)
    for (const lien of await nav.getByRole('link').all()) await expectCible44(lien)
  })
})

// critère 5, on both projects
test('on /annales, S’entraîner is the only current section without a redundant breadcrumb', async ({
  page,
}) => {
  await page.goto('/annales')
  await expect(page.getByRole('heading', { level: 1, name: 'Annales' })).toBeVisible()

  const nav = navigation(page)
  const courants = nav.locator('[aria-current="page"]')
  await expect(courants).toHaveCount(1)
  await expect(courants).toHaveAccessibleName('S’entraîner')
  await expect(nav.getByRole('link', { name: 'Bibliothèque' })).not.toHaveAttribute('aria-current')

  await expect(page.getByRole('navigation', { name: "Fil d'ariane" })).toHaveCount(0)
})

// critère 9, on both projects: a first visit opens the interactive mode (mode-interactif.spec.ts),
// where the navigations step aside; no link to the annales is left on screen.
test('the interactive mode of a chapter shows no link to the annales', async ({ page }) => {
  await page.goto(CHAPITRE)
  // Keys and layout settle once React has hydrated the page and owns the URL.
  await expect(page).toHaveURL(/\?diapo=/)
  await expect(page.locator('[data-chapitre-mode=interactif]').first()).toBeAttached()

  await expect(page.locator('a[href="/annales"]:visible')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'S’entraîner', exact: true })).toHaveCount(0)
})
