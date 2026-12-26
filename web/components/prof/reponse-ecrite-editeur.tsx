'use client'

import { useState } from 'react'

import { marqueChamp, marqueGroupe, useChamp } from '@/components/prof/problemes-du-bloc'
import { compterTrous, MARQUEUR_TROU, type Bloc } from '@/lib/cours-editeur'

type Props = {
  bloc: Bloc
  onModifier: (patch: Record<string, unknown>) => void
  onFocusBloc?: () => void
}

const saisie = `w-full rounded-md border border-line bg-surface-page px-2 py-1.5 font-prose text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${marqueChamp}`
const titre = 'mb-1 font-display text-xs font-bold uppercase tracking-wide text-ink-muted'

const decouper = (texte: string, separateur: string) =>
  texte
    .split(separateur)
    .map((t) => t.trim())
    .filter((t) => t !== '')

function Correction({ children }: { children: string }) {
  return (
    <p className={titre}>
      {children}
      <span className="ml-1 font-normal normal-case tracking-normal">· non montré à l’élève</span>
    </p>
  )
}

function Casse({ bloc, onModifier }: Props) {
  return (
    <label className="flex items-center gap-1.5 font-prose text-xs text-ink-muted">
      <input
        type="checkbox"
        checked={bloc.caseSensitive === true}
        onChange={(e) => onModifier({ caseSensitive: e.target.checked || undefined })}
        className="accent-accent"
      />
      Majuscules obligatoires
    </label>
  )
}

/** « Mots à écrire » (ADR 0062) : une phrase à trous, et les réponses acceptées de chaque trou. */
export function MotsAEcrireEditeur({ bloc, onModifier, onFocusBloc }: Props) {
  const { champ, groupe } = useChamp()
  const template = typeof bloc.template === 'string' ? bloc.template : ''
  const attendus = (Array.isArray(bloc.expected) ? bloc.expected : []) as string[][]
  // Le texte tel que tapé : le redécouper à chaque frappe effacerait le « / » en cours.
  const [textes, setTextes] = useState(() => attendus.map((a) => a.join(' / ')))
  return (
    <div className="flex flex-col gap-3" onFocus={onFocusBloc}>
      <div>
        <p className={titre}>Phrase à compléter</p>
        <textarea
          rows={2}
          aria-label="Phrase à compléter"
          placeholder="Ex. Nous (finir) {} nos devoirs."
          value={template}
          onChange={(e) =>
            onModifier({
              template: e.target.value,
              expected: Array.from(
                { length: compterTrous(e.target.value) },
                (_, i) => attendus[i] ?? decouper(textes[i] ?? '', '/')
              ),
            })
          }
          className={`${saisie} resize-y leading-relaxed`}
          {...champ('template')}
        />
        <p className="mt-1 font-prose text-xs text-ink-muted">
          Écris {MARQUEUR_TROU} à la place de chaque mot que l’élève doit écrire.
        </p>
      </div>
      {attendus.length > 0 && (
        <div className={marqueGroupe} {...groupe('expected')}>
          <Correction>Réponse de chaque trou</Correction>
          <ol className="flex flex-col gap-1.5">
            {attendus.map((_, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-14 shrink-0 font-display text-xs font-bold text-ink-muted">
                  Trou {i + 1}
                </span>
                <input
                  className={saisie}
                  aria-label={`Réponse du trou ${i + 1}`}
                  placeholder="Ex. clé / clef"
                  value={textes[i] ?? ''}
                  onChange={(e) => {
                    const suite = [...textes]
                    suite[i] = e.target.value
                    setTextes(suite)
                    onModifier({
                      expected: attendus.map((a, j) =>
                        j === i ? decouper(e.target.value, '/') : a
                      ),
                    })
                  }}
                  {...champ(`expected[${i}]`)}
                />
              </li>
            ))}
          </ol>
          <p className="mt-1 font-prose text-xs text-ink-muted">
            Les accents comptent. Sépare plusieurs réponses acceptées par une barre : clé / clef.
          </p>
        </div>
      )}
      <Casse bloc={bloc} onModifier={onModifier} />
    </div>
  )
}

/** « Phrase à transformer » (ADR 0062) : la phrase de départ et les phrases acceptées. */
export function TransformerEditeur({ bloc, onModifier, onFocusBloc }: Props) {
  const { champ } = useChamp()
  const [acceptees, setAcceptees] = useState(() =>
    (Array.isArray(bloc.expected) ? bloc.expected : []).join('\n')
  )
  return (
    <div className="flex flex-col gap-3" onFocus={onFocusBloc}>
      <label className="block">
        <span className={`${titre} block`}>Phrase de départ</span>
        <textarea
          rows={2}
          placeholder="Ex. Le cheval galope."
          value={typeof bloc.source === 'string' ? bloc.source : ''}
          onChange={(e) => onModifier({ source: e.target.value })}
          className={`${saisie} resize-y leading-relaxed`}
          {...champ('source')}
        />
      </label>
      <div>
        <Correction>Phrase transformée</Correction>
        <textarea
          rows={2}
          aria-label="Phrases acceptées"
          placeholder="Ex. Les chevaux galopent."
          value={acceptees}
          onChange={(e) => {
            setAcceptees(e.target.value)
            onModifier({ expected: [...new Set(decouper(e.target.value, '\n'))] })
          }}
          className={`${saisie} resize-y leading-relaxed`}
          {...champ('expected')}
        />
        <p className="mt-1 font-prose text-xs text-ink-muted">
          Une phrase acceptée par ligne. Les accents comptent, pas la ponctuation.
        </p>
      </div>
      <Casse bloc={bloc} onModifier={onModifier} />
    </div>
  )
}
