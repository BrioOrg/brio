'use client'

import { wordsOf } from '@brio/content'

import { marqueChamp, marqueGroupe, useChamp } from '@/components/prof/problemes-du-bloc'
import { RepererMots } from '@/components/reperer-mots'
import type { Bloc } from '@/lib/cours-editeur'

/** The words an edit changed, `debut` included and `fin` excluded, and how many it added. */
export function motsModifies(avant: string, apres: string) {
  const a = wordsOf(avant)
  const b = wordsOf(apres)
  const max = Math.min(a.length, b.length)
  let debut = 0
  while (debut < max && a[debut] === b[debut]) debut++
  let fin = 0
  while (fin < max - debut && a[a.length - 1 - fin] === b[b.length - 1 - fin]) fin++
  return { debut, fin: a.length - fin, ajoutes: b.length - a.length }
}

/**
 * Keeps the chosen words when the passage is edited: those before the first changed word keep their
 * rank, those after the last changed one shift with the text, those in between are dropped.
 */
export function suivreMots(avant: string, apres: string, choisis: readonly number[]): number[] {
  const { debut, fin, ajoutes } = motsModifies(avant, apres)
  return choisis.flatMap((n) => (n < debut ? [n] : n >= fin ? [n + ajoutes] : []))
}

/** « Repérer des mots » (ADR 0060) : on écrit le texte, puis on touche les mots à trouver. */
export function RepererMotsEditeur({
  bloc,
  onModifier,
  onFocusBloc,
}: {
  bloc: Bloc
  onModifier: (patch: Record<string, unknown>) => void
  onFocusBloc?: () => void
}) {
  const { champ, groupe } = useChamp()
  const passage = typeof bloc.passage === 'string' ? bloc.passage : ''
  const attendus = (Array.isArray(bloc.expected) ? bloc.expected : []) as number[]
  return (
    <div className="flex flex-col gap-3">
      <textarea
        rows={3}
        aria-label="Texte à observer"
        placeholder="Écris ou colle la phrase ou le texte…"
        value={passage}
        onFocus={onFocusBloc}
        onChange={(e) =>
          onModifier({
            passage: e.target.value,
            expected: suivreMots(passage, e.target.value, attendus),
          })
        }
        {...champ('passage')}
        className={`w-full resize-y rounded-md border border-line bg-surface-page px-2 py-1.5 font-prose text-base leading-relaxed text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${marqueChamp}`}
      />
      {wordsOf(passage).length > 0 && (
        <div className={marqueGroupe} {...groupe('expected')}>
          <p className="mb-1.5 font-prose text-sm text-ink-muted">
            Touche les mots que l’élève doit trouver ({attendus.length}).
          </p>
          <RepererMots
            passage={passage}
            choisis={attendus}
            onBasculer={(mot) =>
              onModifier({
                expected: attendus.includes(mot)
                  ? attendus.filter((n) => n !== mot)
                  : [...attendus, mot].sort((a, b) => a - b),
              })
            }
          />
        </div>
      )}
    </div>
  )
}
