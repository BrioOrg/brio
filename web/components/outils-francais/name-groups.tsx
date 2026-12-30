'use client'

import { useState } from 'react'
import {
  namingHint,
  SENTENCE_ROLES,
  WORKSHOP_ROLES,
  type WorkshopRole,
  type WorkshopSentence,
} from '@brio/content'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { SelectInput } from '@/components/ui/select-input'

import { typo } from '@/components/outils/tool-parts'

type Names = Readonly<Record<number, WorkshopRole | undefined>>

/**
 * The student names each group. A wrong name opens the test to try, never the answer; the answer is
 * there on request once they have tried. No score: nothing is stored.
 */
export function NameGroups({ sentence }: { sentence: WorkshopSentence }) {
  const [names, setNames] = useState<Names>({})
  const [checked, setChecked] = useState<Names>({})
  const [tried, setTried] = useState(false)
  const { groups } = sentence

  const named = groups.filter((_, i) => names[i]).length
  const right = groups.every((g, i) => checked[i] === g.role)

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        setChecked(names)
        setTried(true)
      }}
    >
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {groups.map((g, i) => {
          // A verdict holds for the name it was given on, and goes as soon as the name changes.
          const verdict =
            checked[i] && checked[i] === names[i]
              ? checked[i] === g.role
                ? 'right'
                : 'wrong'
              : null
          return (
            <li key={i} className="grid grid-cols-1 content-start gap-1.5">
              <SelectInput
                label={`« ${g.text} »`}
                value={names[i] ?? ''}
                aria-describedby={verdict ? `nom-${sentence.id}-${i}` : undefined}
                onChange={(e) => {
                  const role = WORKSHOP_ROLES.find((r) => r === e.target.value)
                  setNames({ ...names, [i]: role })
                }}
              >
                <option value="">Choisis sa fonction</option>
                {WORKSHOP_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {SENTENCE_ROLES[role]}
                  </option>
                ))}
              </SelectInput>
              {verdict && (
                <p
                  id={`nom-${sentence.id}-${i}`}
                  className="flex items-start gap-2 text-sm text-ink"
                >
                  <Icon
                    name={verdict === 'right' ? 'check' : 'arrow-clockwise'}
                    size={18}
                    weight="bold"
                    className={`shrink-0 ${verdict === 'right' ? 'text-success' : 'text-feedback-incorrect'}`}
                  />
                  {verdict === 'right' ? 'Bien vu !' : typo(`Pas tout à fait. ${namingHint(g)}`)}
                </p>
              )}
            </li>
          )
        })}
      </ul>
      <p role="status" className="font-bold text-ink empty:hidden">
        {tried && right && 'Exactement ! Tu as nommé tous les groupes.'}
        {tried &&
          !right &&
          named < groups.length &&
          'Il reste des groupes à nommer : continue quand tu veux.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={named === 0}>
          Vérifier
        </Button>
        {tried && !right && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              const answers = Object.fromEntries(groups.map((g, i) => [i, g.role]))
              setNames(answers)
              setChecked({})
              setTried(false)
            }}
          >
            Voir les réponses
          </Button>
        )}
      </div>
    </form>
  )
}
