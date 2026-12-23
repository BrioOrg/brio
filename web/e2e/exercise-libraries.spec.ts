import { randomUUID } from 'node:crypto'

import { expect, test, type BrowserContext } from '@playwright/test'

const BRIO_TITLE = 'Le périmètre du jardin'
const BRIO_COURSE_TITLE = 'Développer, factoriser, réduire, démontrer'
const FIRST_COURSE = {
  id: '00000000-0000-4000-8000-00000000c001',
  title: 'Les fractions, version M. Dubois',
}
const SECOND_COURSE = {
  id: '00000000-0000-4000-8000-00000000c003',
  title: 'Les angles, version M. Dubois',
}

async function useSession(context: BrowserContext, baseURL: string | undefined, session: string) {
  await context.clearCookies()
  await context.addCookies([{ name: 'JSESSIONID', value: session, url: baseURL ?? '' }])
}

async function publishExercise(context: BrowserContext, coursId: string, title: string) {
  const saved = await context.request.post('/api/prof/exercices-rediges', {
    data: {
      coursId,
      titre: title,
      enonce: 'Développe puis réduis l’expression 2(2x + 3).',
      reponseAttendue: '4x+6',
      corrige: 'On distribue le facteur 2 : 2(2x + 3) = 4x + 6.',
      modeCorrection: 'automatique',
      photoAutorisee: false,
    },
  })
  expect(saved.ok()).toBe(true)
  const exercise: { id: string } = await saved.json()
  const published = await context.request.post(`/api/prof/exercices-rediges/${exercise.id}/publier`)
  expect(published.ok()).toBe(true)
  return exercise.id
}

test('requires a subject choice before showing even the only Brio exercise', async ({ page }) => {
  await page.goto('/explorer/exercices')

  await expect(page.getByRole('heading', { name: 'Exercices Brio', exact: true })).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Choisis une matière', exact: true })
  ).toBeVisible()
  await expect(page.getByRole('link', { name: new RegExp(BRIO_TITLE) })).toHaveCount(0)
  await page.getByRole('link', { name: 'Mathématiques', exact: true }).click()

  await expect(page).toHaveURL(/[?&]matiere=mathematiques(?:&|$)/)
  await expect(page.getByRole('link', { name: new RegExp(BRIO_TITLE) })).toBeVisible()

  // An unsupported subject in a saved or edited URL cannot fall back to maths.
  await page.goto('/explorer/exercices?matiere=francais&niveau=5e')
  await expect(page.getByRole('link', { name: new RegExp(BRIO_TITLE) })).toHaveCount(0)
})

test('keeps the Brio exercise library return separate from its named course link', async ({
  context,
  baseURL,
  page,
}) => {
  // Keep the unsubmitted reader independent of the correction journeys running in parallel.
  await useSession(context, baseURL, 'e2e-hors-catalogue')
  const library = '/explorer/exercices?matiere=mathematiques&niveau=5e'
  await page.goto(library)
  await page.getByRole('link', { name: new RegExp(BRIO_TITLE) }).click()

  await expect(page.getByRole('heading', { level: 1, name: BRIO_TITLE })).toBeVisible()
  const course = page.getByRole('link', {
    name: `Revoir le cours : ${BRIO_COURSE_TITLE}`,
    exact: true,
  })
  await expect(course).toHaveAttribute('href', '/5e/mathematiques/developper-reduire')
  await expect(page.getByRole('heading', { name: 'Corrigé', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Quitter l’exercice', exact: true }).click()

  await expect(page).toHaveURL(library)
  await expect(page.getByRole('link', { name: new RegExp(BRIO_TITLE) })).toBeVisible()
})

test('groups teacher exercises by course after choosing the subject and keeps Brio separate', async ({
  context,
  baseURL,
  page,
}, testInfo) => {
  const suffix = `${testInfo.project.name}-${randomUUID()}`
  const firstTitle = `Calcul littéral ${suffix}`
  const secondTitle = `Autre démarche ${suffix}`
  await useSession(context, baseURL, `e2e-enseignant-${randomUUID()}`)
  await publishExercise(context, FIRST_COURSE.id, firstTitle)
  await publishExercise(context, SECOND_COURSE.id, secondTitle)
  await useSession(context, baseURL, 'e2e-eleve')
  await page.goto('/ma-classe/exercices')

  await expect(
    page.getByRole('heading', { name: 'Choisis une matière', exact: true })
  ).toBeVisible()
  await expect(page.getByRole('link', { name: firstTitle, exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: secondTitle, exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Mathématiques', exact: true }).click()

  const firstGroup = page.getByRole('region', { name: FIRST_COURSE.title, exact: true })
  const secondGroup = page.getByRole('region', { name: SECOND_COURSE.title, exact: true })
  await expect(firstGroup.getByRole('link', { name: firstTitle, exact: true })).toBeVisible()
  await expect(firstGroup.getByRole('link', { name: secondTitle, exact: true })).toHaveCount(0)
  await expect(secondGroup.getByRole('link', { name: secondTitle, exact: true })).toBeVisible()
  await expect(secondGroup.getByRole('link', { name: firstTitle, exact: true })).toHaveCount(0)
  await expect(
    firstGroup.getByRole('link', { name: `Revoir le cours : ${FIRST_COURSE.title}`, exact: true })
  ).toHaveAttribute('href', `/cours/${FIRST_COURSE.id}`)
  await expect(page.getByRole('link', { name: new RegExp(BRIO_TITLE) })).toHaveCount(0)

  await page.goto('/explorer/exercices?matiere=mathematiques&niveau=5e')
  await expect(page.getByRole('link', { name: new RegExp(BRIO_TITLE) })).toBeVisible()
  await expect(page.getByRole('link', { name: firstTitle, exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: secondTitle, exact: true })).toHaveCount(0)
})

test('does not carry a selected subject or another class exercises across a class switch', async ({
  page,
}) => {
  await page.route('**/api/moi/classes', async (route) => {
    const response = await route.fetch()
    const classes = await response.json()
    await route.fulfill({
      json: [...classes, { ...classes[0], id: 'classe-5eC-exercices', libelle: '5e C' }],
    })
  })
  await page.goto('/ma-classe/exercices')
  await page.getByRole('button', { name: 'Mathématiques', exact: true }).click()
  await expect(page).toHaveURL(/[?&]matiere=mathematiques(?:&|$)/)

  await page
    .getByRole('combobox', { name: 'Classe', exact: true })
    .selectOption('classe-5eC-exercices')

  await expect(page).not.toHaveURL(/[?&]matiere=/)
  await expect(page.getByRole('region', { name: FIRST_COURSE.title, exact: true })).toHaveCount(0)
  await expect(page.getByRole('region', { name: SECOND_COURSE.title, exact: true })).toHaveCount(0)
})

test('opens a course exercise through the dedicated tab without mixing it with the course', async ({
  page,
}) => {
  await page.goto('/5e/mathematiques/developper-reduire')

  const courseTab = page.getByRole('tab', { name: 'Cours', exact: true })
  const exercisesTab = page.getByRole('tab', { name: 'Exercices', exact: true })
  await expect(courseTab).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('link', { name: new RegExp(BRIO_TITLE) })).not.toBeVisible()
  await exercisesTab.click()

  await expect(exercisesTab).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('link', { name: new RegExp(BRIO_TITLE) }).click()
  await page.getByRole('link', { name: 'Quitter l’exercice', exact: true }).click()

  await expect(exercisesTab).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('link', { name: new RegExp(BRIO_TITLE) })).toBeVisible()
})
