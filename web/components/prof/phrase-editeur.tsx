'use client'

import { useRef, useState } from 'react'
import {
  bracketSentence,
  plainSentence,
  sentenceSpans,
  SENTENCE_ROLES,
  splitWords,
  wordsOf,
} from '@brio/content'
import type { SentenceAgreement, SentenceRole, SentenceSpan } from '@brio/content'

import { TEINTES_ROLES } from '@/components/phrase-analysee'
import { marqueChamp, marqueGroupe, useChamp } from '@/components/prof/problemes-du-bloc'
import { motsModifies } from '@/components/prof/reperer-mots-editeur'
import type { Bloc } from '@/lib/cours-editeur'

const FONCTIONS: SentenceRole[] = [
  'subject',
  'verb',
  'direct-object',
  'indirect-object',
  'attribute',
  'adverbial',
]
const NATURES: SentenceRole[] = [
  'noun',
  'determiner',
  'adjective',
  'pronoun',
  'adverb',
  'preposition',
  'conjunction',
]

/** An agreement while it is edited holds its two groups themselves, so it follows them. */
type Accord = { groupe: SentenceSpan; avec: SentenceSpan }

function lire(bloc: Bloc): { phrase: string; groupes: SentenceSpan[]; accords: Accord[] } {
  const texte = typeof bloc.text === 'string' ? bloc.text : ''
  const groupes = sentenceSpans(
    texte,
    (Array.isArray(bloc.groups) ? bloc.groups : []) as SentenceRole[]
  )
  const accords = (
    (Array.isArray(bloc.agreements) ? bloc.agreements : []) as SentenceAgreement[]
  ).flatMap((a) => {
    const groupe = groupes[a.group - 1]
    const avec = groupes[a.with - 1]
    return groupe && avec ? [{ groupe, avec }] : []
  })
  return { phrase: plainSentence(texte), groupes, accords }
}

/** The fields of the block; an agreement whose group is gone goes with it. */
function ecrire(phrase: string, groupes: SentenceSpan[], accords: Accord[]) {
  const tries = [...groupes].sort((a, b) => a.from - b.from)
  const agreements = accords
    .map((a) => ({ group: tries.indexOf(a.groupe) + 1, with: tries.indexOf(a.avec) + 1 }))
    .filter((a) => a.group > 0 && a.with > 0)
  return {
    text: bracketSentence(phrase, tries),
    groups: tries.map((g) => g.role),
    agreements: agreements.length > 0 ? agreements : undefined,
  }
}

/** Applies a change to the groups, and to the same groups inside the agreements. */
function remplacer(
  groupes: SentenceSpan[],
  accords: Accord[],
  change: (g: SentenceSpan) => SentenceSpan | null
): { groupes: SentenceSpan[]; accords: Accord[] } {
  const nouveaux = new Map(groupes.map((g) => [g, change(g)]))
  return {
    groupes: [...nouveaux.values()].filter((g) => g !== null),
    accords: accords.flatMap((a) => {
      const groupe = nouveaux.get(a.groupe)
      const avec = nouveaux.get(a.avec)
      return groupe && avec ? [{ groupe, avec }] : []
    }),
  }
}

/**
 * A group after the sentence is edited: it follows its words, and keeps what is written inside it. An
 * edit that runs over one of its ends drops it.
 */
export function suivreGroupe(avant: string, apres: string, g: SentenceSpan): SentenceSpan | null {
  const { debut, fin, ajoutes } = motsModifies(avant, apres)
  if (g.to < debut) return g
  if (g.from >= fin) return { ...g, from: g.from + ajoutes, to: g.to + ajoutes }
  const dedans = g.from <= debut && g.to >= fin - 1 && g.to + ajoutes >= g.from
  return dedans ? { ...g, to: g.to + ajoutes } : null
}

const saisie = `w-full rounded-md border border-line bg-surface-page px-2 py-1.5 font-prose text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${marqueChamp}`

/** « Phrase analysée » (ADR 0061) : on écrit la phrase, on touche un groupe, on dit ce qu'il est. */
export function PhraseEditeur({
  bloc,
  onModifier,
  onFocusBloc,
}: {
  bloc: Bloc
  onModifier: (patch: Record<string, unknown>) => void
  onFocusBloc?: () => void
}) {
  const { champ, groupe: marque } = useChamp()
  const { phrase, groupes, accords } = lire(bloc)
  const [choix, setChoix] = useState<{ from: number; to: number } | null>(null)
  // La phrase à l'entrée dans le champ : comparée frappe par frappe, « Hier, » écrit devant
  // « Les enfants » passerait par « HLes enfants » et le groupe ne retrouverait plus ses mots.
  const depart = useRef<ReturnType<typeof lire> | null>(null)
  const mots = wordsOf(phrase)
  const nomDe = (g: { from: number; to: number }) => mots.slice(g.from, g.to + 1).join(' ')
  const actif = choix && groupes.find((g) => g.from === choix.from && g.to === choix.to)
  const accord = actif && accords.find((a) => a.groupe === actif)

  const toucher = (mot: number) => {
    const existant = groupes.find((g) => mot >= g.from && mot <= g.to)
    if (existant) setChoix({ from: existant.from, to: existant.to })
    else if (!choix || actif) setChoix({ from: mot, to: mot })
    else if (choix.from === mot && choix.to === mot) setChoix(null)
    else {
      const from = Math.min(choix.from, mot)
      const to = Math.max(choix.to, mot)
      // Un groupe déjà nommé entre les deux : on repart du mot touché.
      const coupe = groupes.some((g) => g.from <= to && g.to >= from)
      setChoix(coupe ? { from: mot, to: mot } : { from, to })
    }
  }

  const nommer = (role: SentenceRole) => {
    if (!choix) return
    if (actif) {
      const suite = remplacer(groupes, accords, (g) => (g === actif ? { ...g, role } : g))
      onModifier(ecrire(phrase, suite.groupes, suite.accords))
    } else {
      onModifier(ecrire(phrase, [...groupes, { ...choix, role }], accords))
    }
  }

  return (
    <div className="rounded-xl border-2 border-line bg-surface-panel p-4" onFocus={onFocusBloc}>
      <span className="mb-3 block font-display text-lg font-extrabold text-ink-muted">
        Phrase analysée
      </span>
      <textarea
        rows={2}
        className={`${saisie} resize-y leading-relaxed`}
        aria-label="Phrase"
        placeholder="Écris la phrase…"
        value={phrase}
        onFocus={() => (depart.current = { phrase, groupes, accords })}
        onBlur={() => (depart.current = null)}
        onChange={(e) => {
          const apres = plainSentence(e.target.value)
          const base = depart.current ?? { phrase, groupes, accords }
          const suite = remplacer(base.groupes, base.accords, (g) =>
            suivreGroupe(base.phrase, apres, g)
          )
          setChoix(null)
          onModifier(ecrire(apres, suite.groupes, suite.accords))
        }}
        {...champ('text')}
      />

      {mots.length > 0 && (
        <div className={`mt-3 ${marqueGroupe}`} {...marque('groups')}>
          <p className="mb-1.5 font-prose text-sm text-ink-muted">
            Touche le premier et le dernier mot d’un groupe, puis dis ce qu’il est.
          </p>
          <div
            role="group"
            aria-label="Mots de la phrase"
            className="rounded-lg border-2 border-line p-3 font-prose text-lg leading-loose text-ink"
          >
            {splitWords(phrase).map(({ text, word }, i) => {
              if (word === undefined) return <span key={i}>{text}</span>
              const g = groupes.find((x) => word >= x.from && word <= x.to)
              const choisi = choix !== null && word >= choix.from && word <= choix.to
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={choisi}
                  onClick={() => toucher(word)}
                  className={`rounded-sm decoration-2 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    choisi ? 'underline decoration-accent' : ''
                  } ${g ? TEINTES_ROLES[g.role].fond : choisi ? 'bg-accent-soft' : 'hover:bg-surface-raised'}`}
                >
                  {text}
                  {g && <span className="sr-only"> ({SENTENCE_ROLES[g.role]})</span>}
                </button>
              )
            })}
          </div>

          {choix && (
            <div className="mt-3 flex flex-col gap-2 font-prose text-sm text-ink-muted">
              <p>
                « <strong className="font-bold text-ink">{nomDe(choix)}</strong> » est :
              </p>
              {[
                { titre: 'Fonctions', roles: FONCTIONS },
                { titre: 'Natures', roles: NATURES },
              ].map(({ titre, roles }) => (
                <div key={titre} role="group" aria-label={titre} className="flex flex-wrap gap-1">
                  {roles.map((role) => (
                    <button
                      key={role}
                      type="button"
                      aria-pressed={actif?.role === role}
                      onClick={() => nommer(role)}
                      className={`rounded-pill border px-3 py-1 font-display text-xs font-bold ${
                        actif?.role === role
                          ? 'border-accent bg-accent-soft text-accent-ink'
                          : 'border-line text-ink-muted hover:border-accent'
                      }`}
                    >
                      {SENTENCE_ROLES[role]}
                    </button>
                  ))}
                </div>
              ))}
              {actif && (
                <div className="flex flex-wrap items-center gap-3">
                  {groupes.length > 1 && (
                    <label className="flex items-center gap-2">
                      <span className="whitespace-nowrap">S’accorde avec</span>
                      <select
                        className={`${saisie} w-auto`}
                        value={accord ? groupes.indexOf(accord.avec) : ''}
                        onChange={(e) => {
                          const avec = groupes[Number(e.target.value)]
                          const autres = accords.filter((a) => a !== accord)
                          onModifier(
                            ecrire(
                              phrase,
                              groupes,
                              e.target.value === '' ? autres : [...autres, { groupe: actif, avec }]
                            )
                          )
                        }}
                        {...champ('agreements')}
                      >
                        <option value="">Aucun groupe</option>
                        {groupes.map((g, i) =>
                          g === actif ? null : (
                            <option key={i} value={i}>
                              {nomDe(g)}
                            </option>
                          )
                        )}
                      </select>
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const suite = remplacer(groupes, accords, (g) => (g === actif ? null : g))
                      setChoix(null)
                      onModifier(ecrire(phrase, suite.groupes, suite.accords))
                    }}
                    className="font-display text-sm font-bold text-ink-muted hover:text-danger"
                  >
                    Retirer ce groupe
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <input
        className={`${saisie} mt-3`}
        aria-label="Légende (facultatif)"
        placeholder="Légende (facultatif)"
        value={typeof bloc.caption === 'string' ? bloc.caption : ''}
        onChange={(e) => onModifier({ caption: e.target.value || undefined })}
      />
    </div>
  )
}
