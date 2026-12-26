import { parseSentence, SENTENCE_ROLES } from '@brio/content'
import type { SentencePart, SentenceRole, SentenceSpec } from '@brio/content'

import { RichTextRenderer } from '@/components/blocs/rich-text'

type Teinte = { fond: string; nom: string }

const T1 = { fond: 'bg-tone-1-soft', nom: 'text-tone-1' }
const T2 = { fond: 'bg-tone-2-soft', nom: 'text-tone-2' }
const T3 = { fond: 'bg-tone-3-soft', nom: 'text-tone-3' }
const T4 = { fond: 'bg-tone-4-soft', nom: 'text-tone-4' }
const NEUTRE = { fond: 'bg-surface-raised', nom: 'text-ink-muted' }

// The colour helps to spot a group; the name written under it is what carries the meaning.
export const TEINTES_ROLES: Record<SentenceRole, Teinte> = {
  subject: T1,
  verb: T3,
  'direct-object': T2,
  'indirect-object': T2,
  attribute: T4,
  adverbial: NEUTRE,
  noun: T1,
  determiner: T2,
  adjective: T4,
  pronoun: T3,
  adverb: NEUTRE,
  preposition: NEUTRE,
  conjunction: NEUTRE,
}

/** Gives each group the punctuation stuck to it: a name wider than its words would push it away. */
function avecPonctuation(parts: readonly SentencePart[]): (SentencePart & { suite?: string })[] {
  return parts.map((part, i) => {
    const colle = (p?: SentencePart) =>
      p && p.group === undefined ? (/^[^\s\p{L}\p{N}]+/u.exec(p.text)?.[0] ?? '') : ''
    if (part.group !== undefined) return { ...part, suite: colle(parts[i + 1]) }
    return i > 0 && parts[i - 1].group !== undefined
      ? { text: part.text.slice(colle(part).length) }
      : part
  })
}

/**
 * An analysed sentence (ADR 0061): the name of each group is written under its words. Agreements are
 * sentences below, not arrows: on a phone the two groups are often on different lines.
 */
export function PhraseAnalysee({ id, spec }: { id?: string; spec: SentenceSpec }) {
  const parts = parseSentence(spec.text) ?? [{ text: spec.text }]
  const groupe = (n: number) => parts.find((p) => p.group === n)?.text
  const accords = (spec.agreements ?? []).flatMap((a) => {
    const de = groupe(a.group)
    const avec = groupe(a.with)
    return de && avec ? [{ de, avec }] : []
  })

  return (
    <figure
      id={id}
      className="rounded-xl border-2 border-line bg-surface-panel p-4 text-ink sm:p-6"
    >
      <p className="font-prose text-lg leading-loose">
        {avecPonctuation(parts).map(({ text, group, suite }, i) => {
          const role = group === undefined ? undefined : spec.groups[group - 1]
          const nom = role && SENTENCE_ROLES[role]
          if (!role || !nom) return <span key={i}>{text}</span>
          return (
            <span
              key={i}
              className="mb-2 inline-flex max-w-full flex-col items-center align-baseline leading-normal"
            >
              <span>
                <span className={`rounded-sm px-1.5 py-0.5 ${TEINTES_ROLES[role].fond}`}>
                  {text}
                </span>
                {suite}
              </span>
              <span className="sr-only"> (</span>
              <span
                className={`px-1 text-center font-display text-xs font-bold ${TEINTES_ROLES[role].nom}`}
              >
                {nom}
              </span>
              <span className="sr-only">) </span>
            </span>
          )
        })}
      </p>
      {accords.length > 0 && (
        <ul
          aria-label="Accords"
          className="mt-3 space-y-1 border-t border-line pt-3 font-prose text-base"
        >
          {accords.map(({ de, avec }, i) => (
            <li key={i}>
              « <strong className="font-bold">{de}</strong> » s’accorde avec «{' '}
              <strong className="font-bold">{avec}</strong> ».
            </li>
          ))}
        </ul>
      )}
      {spec.caption && (
        <figcaption className="mt-3 font-prose text-sm text-ink-muted">
          <RichTextRenderer text={spec.caption} />
        </figcaption>
      )}
    </figure>
  )
}
