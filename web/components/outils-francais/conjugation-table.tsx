'use client'

import {
  compareForms,
  conjugateTense,
  PERSONS,
  radicalsNote,
  TENSES,
  type Person,
  type VerbForm,
} from '@brio/content'

import { typo } from '@/components/outils/tool-parts'
import { FormText } from './verb-form'

export const PERSON_LABELS = ['je', 'tu', 'il', 'nous', 'vous', 'ils'] as const
export const personLabel = (person: Person, feminine: boolean) =>
  feminine ? PERSON_LABELS[person].replace('il', 'elle') : PERSON_LABELS[person]

export type Column = Parameters<typeof conjugateTense>

/** All the persons of a tense, beside those of a second one when there is something to compare. */
export function ConjugationTable({
  columns,
  person,
  feminine,
}: {
  columns: readonly Column[]
  person: Person
  feminine: boolean
}) {
  const tables: VerbForm[][] = columns.map((c) => conjugateTense(...c))
  const persons = PERSONS.filter((p) => tables.some((forms) => forms.some((f) => f.person === p)))
  const severalVerbs = new Set(columns.map(([verb]) => verb.infinitive)).size > 1
  const remarks =
    tables.length > 1
      ? compareForms(tables[0], tables[1])
      : [radicalsNote(tables[0])].flatMap((note) => note ?? [])
  const title = ([verb, tense]: Column) =>
    severalVerbs ? `${verb.infinitive}, ${TENSES[tense].label}` : TENSES[tense].label

  return (
    <div className="grid gap-3">
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">
          {columns.map(([verb, tense]) => `${verb.infinitive}, ${TENSES[tense].label}`).join(' ; ')}
        </caption>
        <thead>
          <tr className="border-b-2 border-ink">
            <th scope="col" className="w-14 py-2 text-sm font-extrabold text-ink-muted sm:w-20">
              <span className="sr-only">Personne</span>
            </th>
            {columns.map((c, i) => (
              <th key={i} scope="col" className="px-2 py-2 text-sm font-extrabold text-ink">
                {title(c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {persons.map((p) => (
            <tr
              key={p}
              aria-current={p === person || undefined}
              className="border-b border-line aria-[current]:bg-surface-raised"
            >
              <th scope="row" className="py-2 pl-2 text-sm font-bold text-ink-muted">
                {personLabel(p, feminine)}
              </th>
              {tables.map((forms, i) => {
                const form = forms.find((f) => f.person === p)
                return (
                  <td key={i} className="px-2 py-2 text-base break-words text-ink">
                    {form ? <FormText form={form} /> : <span className="text-ink-muted">–</span>}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {remarks.length > 0 && (
        <ul aria-label="À remarquer" className="grid gap-1 text-sm text-ink">
          {remarks.map((r) => (
            <li key={r}>{typo(r)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
