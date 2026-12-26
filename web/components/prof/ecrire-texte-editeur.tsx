'use client'

import { marqueChamp, useChamp } from '@/components/prof/problemes-du-bloc'
import type { Bloc } from '@/lib/cours-editeur'

const saisie = `w-full rounded-md border border-line bg-surface-page px-2 py-1.5 font-prose text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${marqueChamp}`

const lignes = (v: unknown) => (Array.isArray(v) ? (v as string[]).join('\n') : '')

/** « Texte à écrire » (ADR 0063) : l'énoncé est saisi par l'éditeur commun, le reste ici. */
export function EcrireTexteEditeur({
  bloc,
  onModifier,
  onFocusBloc,
}: {
  bloc: Bloc
  onModifier: (patch: Record<string, unknown>) => void
  onFocusBloc?: () => void
}) {
  const { champ } = useChamp()
  const zones = [
    {
      cle: 'steps',
      titre: 'Étapes pour guider l’élève',
      aide: 'Facultatif. Une étape par ligne.',
      exemple: 'Ex. Présente ton héros en deux phrases.',
    },
    {
      cle: 'checklist',
      titre: 'Points à vérifier',
      aide: 'Montrés quand l’élève a fini. Un point par ligne, deux au moins.',
      exemple: 'Ex. Chaque phrase commence par une majuscule.',
    },
  ]
  return (
    <div className="flex flex-col gap-3" onFocus={onFocusBloc}>
      {zones.map((z) => (
        <label key={z.cle} className="block">
          <span className="font-display text-xs font-bold uppercase tracking-wide text-ink-muted">
            {z.titre}
          </span>
          <span className="mb-1 block font-prose text-xs text-ink-muted">{z.aide}</span>
          <textarea
            rows={4}
            {...champ(z.cle)}
            aria-label={z.titre}
            placeholder={z.exemple}
            value={lignes(bloc[z.cle])}
            onChange={(e) => onModifier({ [z.cle]: e.target.value.split('\n') })}
            className={saisie}
          />
        </label>
      ))}
      <label className="block">
        <span className="font-display text-xs font-bold uppercase tracking-wide text-ink-muted">
          Un exemple de texte
        </span>
        <span className="mb-1 block font-prose text-xs text-ink-muted">
          L’élève peut l’ouvrir après avoir écrit le sien.
        </span>
        <textarea
          rows={6}
          {...champ('solution')}
          aria-label="Un exemple de texte"
          value={(bloc.solution as string) ?? ''}
          onChange={(e) => onModifier({ solution: e.target.value })}
          className={saisie}
        />
      </label>
      <p className="font-prose text-xs text-ink-muted">
        L’élève se relit seul : tu ne reçois pas son texte. Pour le lire et le corriger, donne un
        exercice « Réponse rédigée ».
      </p>
    </div>
  )
}
