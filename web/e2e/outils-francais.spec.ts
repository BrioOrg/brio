import { expect, test, type Page } from '@playwright/test'

// The two French tools of the Bibliothèque (ADR 0066).

type Point = { x: number; y: number }

async function openTool(page: Page, name: RegExp) {
  await page.goto('/explorer')
  await page
    .getByRole('region', { name: 'Les outils' })
    .getByRole('list', { name: 'Français' })
    .getByRole('link', { name })
    .click()
}

/** Nothing is wider than the screen: a long form or a long group wraps. */
async function expectNoSideScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  )
  expect(extra).toBeLessThanOrEqual(0)
  // The page clips what sticks out, so also look inside each card.
  const cut = await page
    .locator('main section')
    .evaluateAll(
      (cards) =>
        cards.filter((card) =>
          [...card.querySelectorAll('select, input, button, p, table')].some(
            (el) => el.getBoundingClientRect().right > card.getBoundingClientRect().right
          )
        ).length
    )
  expect(cut).toBe(0)
}

test('conjugates a typed verb, compares two tenses and takes the challenge', async ({ page }) => {
  await openTool(page, /Machine à conjuguer/)
  await expect(page).toHaveURL('/explorer/conjugaison', { timeout: 20_000 })

  await page.getByRole('textbox', { name: 'Verbe à l’infinitif' }).fill('recevoir')
  await page.getByRole('button', { name: 'Conjuguer', exact: true }).click()
  await page.getByRole('combobox', { name: 'Temps', exact: true }).selectOption('futur')
  await expect(page.getByRole('heading', { name: '« recevoir », futur simple' })).toBeVisible()
  await expect(page.getByText('nous recevrons').first()).toBeVisible()

  await page.getByRole('button', { name: 'Avec un autre temps' }).click()
  await expect(page.getByRole('row', { name: /^nous/ })).toContainText('nous recevrions')

  await page.getByRole('button', { name: 'Commencer le défi' }).click()
  const field = page.getByRole('region', { name: 'Le défi' }).getByRole('textbox')
  await expect(field).toBeFocused()
  await field.fill('zzz')
  await page.keyboard.press('Enter')
  await expect(page.getByText(/^Presque/)).toBeVisible()
  await page.getByRole('button', { name: 'Voir la réponse' }).click()
  await expect(page.getByText(/^On écrit/)).toBeVisible()
})

test('the longest forms fit on the screen', async ({ page }) => {
  await page.goto('/explorer/conjugaison')
  await page.getByRole('textbox', { name: 'Verbe à l’infinitif' }).fill('entreprendre')
  await page.getByRole('button', { name: 'Conjuguer', exact: true }).click()
  await page.getByRole('combobox', { name: 'Temps', exact: true }).selectOption('subjonctif-passe')
  await page.getByRole('button', { name: 'Voix passive' }).click()
  await page.getByRole('button', { name: 'Sujet féminin' }).click()
  await page.getByRole('button', { name: 'Avec un autre temps' }).click()
  await expect(page.getByText('que nous ayons été entreprises').first()).toBeVisible()
  await expectNoSideScroll(page)
})

test('tests the groups of a sentence, then names them', async ({ page }) => {
  await openTool(page, /Atelier de phrases/)
  await expect(page).toHaveURL('/explorer/phrases', { timeout: 20_000 })
  await page.getByRole('button', { name: '6e', exact: true }).click()
  await page.getByRole('combobox', { name: 'Phrase', exact: true }).selectOption('zoe-gouter')

  const bench = page.getByRole('region', { name: 'Teste les groupes' })
  const tiles = bench.getByRole('group', { name: 'Groupes de la phrase' })
  const result = bench.getByRole('status')
  await tiles.getByRole('button', { name: 'le gouter' }).click()
  await bench.getByRole('button', { name: 'Remplacer par un pronom' }).click()
  await expect(result).toContainText('Ce matin, Zoé le prépare dans la cabane.')
  await bench.getByRole('button', { name: 'Remettre « le gouter »' }).click()
  await tiles.getByRole('button', { name: 'le gouter' }).click()
  await bench.getByRole('button', { name: 'Supprimer' }).click()
  await expect(result).toContainText('La phrase ne se dit pas.')

  const naming = page.getByRole('region', { name: 'Nomme les groupes' })
  await naming.getByRole('combobox', { name: '« le gouter »' }).selectOption('adverbial')
  await naming.getByRole('button', { name: 'Vérifier' }).click()
  await expect(naming.getByText(/^Pas tout à fait/)).toBeVisible()
  await naming.getByRole('combobox', { name: '« le gouter »' }).selectOption('direct-object')
  await naming.getByRole('button', { name: 'Vérifier' }).click()
  await expect(naming.getByText('Bien vu !')).toBeVisible()
})

/** Drags with a mouse on a computer, with a finger on a phone. */
async function drag(page: Page, from: Point, to: Point, touch: boolean) {
  // Sideways first: a finger that starts downwards scrolls the page.
  const path = [from, { x: from.x + 30, y: from.y }, { x: to.x, y: from.y }, to]
  if (!touch) {
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    for (const p of path) await page.mouse.move(p.x, p.y, { steps: 4 })
    await page.mouse.up()
    return
  }
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
  for (const p of path.slice(1))
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

test('drags a group to another place', async ({ page, hasTouch }) => {
  await page.goto('/explorer/phrases')
  await page.getByRole('button', { name: '5e', exact: true }).click()
  const bench = page.getByRole('region', { name: 'Teste les groupes' })
  await bench.scrollIntoViewIfNeeded()
  const centre = async (name: string): Promise<Point> => {
    const box = await bench.getByRole('button', { name, exact: true }).boundingBox()
    if (!box) throw new Error(`no tile « ${name} »`)
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  await drag(page, await centre('chaque matin'), await centre('le four'), hasTouch)
  await expect(bench.getByRole('status')).toContainText(
    'Le potier du village allume le four chaque matin.'
  )
  // The drag is not a click: nothing is selected.
  await expect(bench.getByRole('button', { name: 'Supprimer' })).toBeDisabled()
})

test('the longest group fits on the screen', async ({ page }) => {
  await page.goto('/explorer/phrases')
  await page.getByRole('button', { name: '4e', exact: true }).click()
  await page
    .getByRole('combobox', { name: 'Phrase', exact: true })
    .selectOption('spectateurs-acteurs')
  await expectNoSideScroll(page)
})
