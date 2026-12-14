import { render } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

const propsOnglet = vi.hoisted(() => [] as Record<string, unknown>[])
vi.mock('@/components/ma-classe/onglets', () => ({
  OngletAFaire: (props: Record<string, unknown>) => {
    propsOnglet.push(props)
    return null
  },
}))
vi.mock('next/headers', () => ({ cookies: async () => ({ toString: () => 'JSESSIONID=abc' }) }))
vi.mock('@/lib/api', () => ({ getCatalogue: vi.fn(), getCoursVisibles: vi.fn() }))

beforeEach(async () => {
  vi.resetModules()
  propsOnglet.length = 0
  const api = await import('@/lib/api')
  vi.mocked(api.getCoursVisibles).mockResolvedValue([])
})

it('resolves homework chapter links and their subjects from the catalogue', async () => {
  const api = await import('@/lib/api')
  vi.mocked(api.getCatalogue).mockResolvedValue([
    {
      niveauCode: '5e',
      niveauLibelle: 'Cinquième',
      matieres: [
        {
          matiereCode: 'mathematiques',
          matiereLibelle: 'Mathématiques',
          chapitres: [
            { slug: 'fractions', titre: 'Les fractions', dureeEstimeeMinutes: 10, ordre: 1 },
          ],
        },
      ],
    },
  ])
  const { default: Page } = await import('../page')
  render(await Page())
  expect(propsOnglet.at(-1)).toEqual({
    cheminsChapitres: {
      fractions: '/5e/mathematiques/fractions',
    },
    matieresSources: { 'chapitre:fractions': { code: 'mathematiques', libelle: 'Mathématiques' } },
  })
  expect(api.getCoursVisibles).toHaveBeenCalledWith('JSESSIONID=abc')
})

it('keeps the class space available when the catalogue cannot be loaded', async () => {
  const api = await import('@/lib/api')
  vi.mocked(api.getCatalogue).mockRejectedValue(new Error('Unavailable'))
  const { default: Page } = await import('../page')
  render(await Page())
  expect(propsOnglet.at(-1)).toEqual({ cheminsChapitres: {}, matieresSources: {} })
})
