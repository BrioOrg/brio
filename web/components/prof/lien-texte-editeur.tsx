'use client'

import type { ExtractLink } from '@brio/content'

import { marqueChamp, useChamp } from '@/components/prof/problemes-du-bloc'
import type { Bloc, ExtraitDuCours } from '@/lib/cours-editeur'

const saisie = `rounded-md border border-line bg-surface-page px-2 py-1 font-prose text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${marqueChamp}`

/** Relie une question à un texte du cours (ADR 0059) : l'élève peut le rouvrir en répondant. */
export function LienTexteEditeur({
  bloc,
  extraits,
  onModifier,
}: {
  bloc: Bloc
  extraits: ExtraitDuCours[]
  onModifier: (patch: Record<string, unknown>) => void
}) {
  const { champ } = useChamp()
  const lien = bloc.about as ExtractLink | undefined
  // A question of the catalogue may be about a picture (ADR 0065): that link is kept as it is.
  if (lien && 'image' in lien) return null
  if (extraits.length === 0 && !lien) return null
  const connu = extraits.find((e) => e.id === lien?.extract)
  const borne = (cle: 'from' | 'to', v: string) =>
    onModifier({ about: { ...lien, [cle]: v === '' ? undefined : Number(v) } })

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 font-prose text-sm text-ink-muted">
      <label className="flex items-center gap-2">
        Texte lié
        <select
          className={saisie}
          value={lien?.extract ?? ''}
          onChange={(e) =>
            onModifier({ about: e.target.value ? { extract: e.target.value } : undefined })
          }
          {...champ('about')}
        >
          <option value="">Aucun</option>
          {lien && !connu && <option value={lien.extract}>Texte supprimé</option>}
          {extraits.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nom}
            </option>
          ))}
        </select>
      </label>
      {connu && (
        <>
          <label className="flex items-center gap-2">
            du passage
            <input
              type="number"
              min={1}
              max={connu.passages}
              className={`${saisie} w-16`}
              value={lien?.from ?? ''}
              onChange={(e) => borne('from', e.target.value)}
            />
          </label>
          <label className="flex items-center gap-2">
            au passage
            <input
              type="number"
              min={1}
              max={connu.passages}
              className={`${saisie} w-16`}
              value={lien?.to ?? ''}
              onChange={(e) => borne('to', e.target.value)}
            />
          </label>
        </>
      )}
    </div>
  )
}
