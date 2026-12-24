import { beforeEach, expect, it, vi } from 'vitest'

const redirect = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ redirect }))

import Page from '../page'

type Query = Awaited<Parameters<typeof Page>[0]['searchParams']>

beforeEach(() => redirect.mockReset())

it.each<[string, Query, string]>([
  ['no subject', {}, '/entrainement'],
  ['a subject without its level', { matiere: 'francais' }, '/entrainement'],
  ['an ambiguous subject', { matiere: ['a', 'b'], niveau: '5e' }, '/entrainement'],
  ['a subject and its level', { matiere: 'francais', niveau: '5e' }, '/entrainement/5e/francais'],
  [
    'a value that tries to leave the section',
    { matiere: '/evil.example', niveau: '5e' },
    '/entrainement/5e/%2Fevil.example',
  ],
])('sends %s to S’entraîner', async (_case, query, expected) => {
  await Page({ searchParams: Promise.resolve(query) })
  expect(redirect.mock.calls).toEqual([[expected]])
})
