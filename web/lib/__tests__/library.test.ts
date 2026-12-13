import { describe, it, expect } from 'vitest'
import { filterItems, initialFilters } from '../library'
describe('teacher library', () => {
  const items = [
    {
      titre: 'Équations',
      niveauCode: '4e',
      matiereCode: 'maths',
      updatedAt: '2026-03-29T23:59:59',
      createdAt: '2025-01-01',
    },
    {
      titre: 'Angles',
      niveauCode: '5e',
      matiereCode: 'maths',
      updatedAt: '2026-03-30T00:00:00',
      createdAt: '2024-01-01',
    },
  ]
  it('combines accent-insensitive search, level and subject', () => {
    expect(
      filterItems(items, { ...initialFilters, query: ' EQUA ', level: '4e', subject: 'maths' })
    ).toEqual([items[0]])
    expect(filterItems(items, { ...initialFilters, query: 'equa', level: '5e' })).toEqual([])
  })
  it('includes the entire final local day and excludes the next midnight', () => {
    expect(
      filterItems(items, {
        ...initialFilters,
        period: 'custom',
        from: '2026-03-29',
        to: '2026-03-29',
      })
    ).toEqual([items[0]])
    expect(
      filterItems(items, { ...initialFilters, period: '1' }, new Date('2026-03-30T10:00:00'))
    ).toEqual([items[1]])
  })
  it('orders without mutating server data', () => {
    expect(filterItems(items, initialFilters)).toEqual([items[1], items[0]])
    expect(filterItems(items, { ...initialFilters, sort: 'title' })).toEqual([items[1], items[0]])
    expect(filterItems(items, { ...initialFilters, sort: 'createdAt' })).toEqual(items)
  })
})
