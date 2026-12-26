'use client'

import { useState } from 'react'
import { formatExtract, parseExtract } from '@brio/content'
import type { ExtractLayout, ExtractPassage, GlossaryEntry } from '@brio/content'

import { marqueChamp, useChamp } from '@/components/prof/problemes-du-bloc'
import type { Bloc } from '@/lib/cours-editeur'

const DISPOSITIONS: { valeur: ExtractLayout; label: string; aide: string }[] = [
  { valeur: 'prose', label: 'Récit', aide: 'Laisse une ligne vide entre deux paragraphes.' },
  {
    valeur: 'verse',
    label: 'Poème',
    aide: 'Un vers par ligne, une ligne vide entre deux strophes.',
  },
  {
    valeur: 'theatre',
    label: 'Théâtre',
    aide: 'Une réplique par ligne : le nom en majuscules, deux-points, puis le texte.',
  },
]

const SOURCE = [
  { cle: 'author', label: 'Auteur', exemple: 'Ex. Molière' },
  { cle: 'work', label: 'Œuvre', exemple: 'Ex. Les Fourberies de Scapin' },
  { cle: 'date', label: 'Date (facultatif)', exemple: 'Ex. 1671' },
  { cle: 'edition', label: 'Édition ou traduction (facultatif)', exemple: '' },
]

const saisie = `w-full rounded-md border border-line bg-surface-page px-2 py-1.5 font-prose text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${marqueChamp}`

/** Le bloc « Texte à étudier » (ADR 0059) : on colle le texte, il est découpé et numéroté. */
export function ExtraitEditeur({
  bloc,
  onModifier,
  onFocusBloc,
}: {
  bloc: Bloc
  onModifier: (patch: Record<string, unknown>) => void
  onFocusBloc?: () => void
}) {
  const { champ } = useChamp()
  const layout = (bloc.layout as ExtractLayout) ?? 'prose'
  const passages = (Array.isArray(bloc.passages) ? bloc.passages : []) as ExtractPassage[]
  const lexique = (Array.isArray(bloc.glossary) ? bloc.glossary : []) as GlossaryEntry[]
  // Le texte tel que tapé : le redécouper à chaque frappe effacerait les lignes vides en cours.
  const [texte, setTexte] = useState(() => formatExtract(layout, passages))
  const majLexique = (next: GlossaryEntry[]) =>
    onModifier({ glossary: next.length > 0 ? next : undefined })

  return (
    <div className="rounded-xl border-2 border-line bg-surface-panel p-4" onFocus={onFocusBloc}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-display text-lg font-extrabold text-ink-muted">Texte à étudier</span>
        <div role="group" aria-label="Sorte de texte" className="flex gap-1">
          {DISPOSITIONS.map((d) => (
            <button
              key={d.valeur}
              type="button"
              aria-pressed={layout === d.valeur}
              onClick={() =>
                onModifier({ layout: d.valeur, passages: parseExtract(d.valeur, texte) })
              }
              className={`rounded-pill border px-3 py-1 font-display text-xs font-bold ${
                layout === d.valeur
                  ? 'border-accent bg-accent-soft text-accent-ink'
                  : 'border-line text-ink-muted hover:border-accent'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <input
        className={saisie}
        aria-label="Titre du texte (facultatif)"
        placeholder="Titre (facultatif)"
        value={(bloc.title as string) ?? ''}
        onChange={(e) => onModifier({ title: e.target.value || undefined })}
      />
      <textarea
        rows={8}
        className={`${saisie} mt-2 resize-y leading-relaxed`}
        aria-label="Texte"
        placeholder="Colle ou écris le texte…"
        value={texte}
        onChange={(e) => {
          setTexte(e.target.value)
          onModifier({ passages: parseExtract(layout, e.target.value) })
        }}
        {...champ('passages')}
      />
      <p className="mt-1 font-prose text-xs text-ink-muted">
        {DISPOSITIONS.find((d) => d.valeur === layout)?.aide}
      </p>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {SOURCE.map(({ cle, label, exemple }) => (
          <label key={cle} className="font-prose text-xs text-ink-muted">
            {label}
            <input
              className={saisie}
              placeholder={exemple}
              value={(bloc[cle] as string) ?? ''}
              onChange={(e) => onModifier({ [cle]: e.target.value || undefined })}
              {...champ(cle)}
            />
          </label>
        ))}
      </div>

      <div className="mt-3 border-t border-line pt-3">
        <p className="mb-2 font-display text-xs font-bold uppercase tracking-wide text-ink-muted">
          Mots expliqués
        </p>
        <ul className="flex flex-col gap-2">
          {lexique.map((entree, i) => {
            const maj = (patch: Partial<GlossaryEntry>) =>
              majLexique(lexique.map((g, j) => (j === i ? { ...g, ...patch } : g)))
            return (
              <li key={i} className="flex items-start gap-2">
                <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_2fr]">
                  <input
                    className={saisie}
                    aria-label={`Mot ${i + 1}`}
                    placeholder="Le mot, comme dans le texte"
                    value={entree.term}
                    onChange={(e) => maj({ term: e.target.value })}
                    {...champ(`glossary[${i}].term`)}
                  />
                  <input
                    className={saisie}
                    aria-label={`Explication du mot ${i + 1}`}
                    placeholder="Ce qu’il veut dire ici"
                    value={entree.definition}
                    onChange={(e) => maj({ definition: e.target.value })}
                    {...champ(`glossary[${i}].definition`)}
                  />
                </div>
                <button
                  type="button"
                  aria-label={`Supprimer le mot ${i + 1}`}
                  onClick={() => majLexique(lexique.filter((_, j) => j !== i))}
                  className="mt-2 shrink-0 text-ink-muted hover:text-danger"
                >
                  ✕
                </button>
              </li>
            )
          })}
        </ul>
        <button
          type="button"
          onClick={() => majLexique([...lexique, { term: '', definition: '' }])}
          className="mt-2 font-display text-sm font-bold text-accent-ink hover:underline"
        >
          ＋ Expliquer un mot
        </button>
      </div>
    </div>
  )
}
