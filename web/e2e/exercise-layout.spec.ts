import { expect, test } from '@playwright/test'

for (const width of [360, 768, 1280]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`${width}px ${colorScheme}`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme })
      test('keeps subject selection, cards, reader and course tab within the viewport', async ({
        page,
      }, testInfo) => {
        await page.goto('/explorer/exercices')
        await expect(page.getByRole('heading', { name: 'Choisis une matière' })).toBeVisible()
        await page.getByRole('link', { name: 'Mathématiques', exact: true }).click()
        const exercise = page.getByRole('link', { name: /Le périmètre du jardin/ })
        await expect(exercise).toBeVisible()
        await expect
          .poll(() =>
            page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
          )
          .toBe(true)
        await page.screenshot({
          path: testInfo.outputPath('brio-exercise-cards.png'),
          fullPage: true,
        })
        await exercise.click()
        await expect(page.getByRole('heading', { name: 'Ta réponse', exact: true })).toBeVisible()
        await expect
          .poll(() =>
            page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
          )
          .toBe(true)
        await page.screenshot({ path: testInfo.outputPath('exercise-reader.png'), fullPage: true })
        await page.goto('/5e/mathematiques/developper-reduire?onglet=exercices')
        await expect(page.getByRole('tab', { name: 'Exercices', exact: true })).toHaveAttribute(
          'aria-selected',
          'true'
        )
        await expect(
          page.getByRole('complementary', { name: 'Sommaire et tuteur' })
        ).not.toBeVisible()
        await expect(page.getByRole('link', { name: /Le périmètre du jardin/ })).toBeVisible()
        await expect
          .poll(() =>
            page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
          )
          .toBe(true)
      })
    })
  }
}
