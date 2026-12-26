'use client'

import { typedWords } from '@brio/content'

/** Which pieces of what the student wrote are right, by rank; a missing one is never mentioned. */
export type Verdicts = ReadonlyMap<number, boolean>

// Spelling is what is being assessed: the phone must neither correct nor suggest it.
export const SANS_CORRECTEUR = {
  autoComplete: 'off',
  autoCorrect: 'off',
  autoCapitalize: 'off',
  spellCheck: false,
} as const

const JUSTE = 'bg-surface-result-correct underline decoration-accent'
const FAUX = 'bg-surface-result-incorrect line-through decoration-feedback-incorrect'

function Verdict({ texte, juste }: { texte: string; juste: boolean }) {
  return (
    <span className={`rounded-sm px-1 decoration-2 underline-offset-4 ${juste ? JUSTE : FAUX}`}>
      {texte}
      <span className="sr-only">{juste ? ' (juste)' : ' (à corriger)'}</span>
    </span>
  )
}

/** A sentence whose blanks are typed (`typed-blank`, ADR 0062). */
export function PhraseACompleter({
  template,
  saisies,
  verdicts,
  onSaisir,
}: {
  template: string
  saisies: readonly string[]
  /** Set once the answer is checked: the blanks can no longer be changed. */
  verdicts?: Verdicts
  onSaisir: (trou: number, texte: string) => void
}) {
  const morceaux = template.split('{}')
  return (
    <p className="whitespace-pre-line font-prose text-lg leading-loose text-ink">
      {morceaux.map((morceau, i) => (
        <span key={i}>
          {morceau}
          {i < morceaux.length - 1 &&
            (verdicts ? (
              <Verdict texte={saisies[i] ?? ''} juste={verdicts.get(i) === true} />
            ) : (
              <input
                {...SANS_CORRECTEUR}
                type="text"
                aria-label={`Trou ${i + 1}`}
                value={saisies[i] ?? ''}
                onChange={(e) => onSaisir(i, e.target.value)}
                className="mx-1 w-28 max-w-full rounded-t-md border-b-2 border-ink-muted bg-surface-page px-2 py-0.5 text-center font-prose text-lg text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
            ))}
        </span>
      ))}
    </p>
  )
}

/** A sentence to transform (`rewrite`, ADR 0062): the one given, then the student's. */
export function PhraseATransformer({
  source,
  texte,
  verdicts,
  onSaisir,
}: {
  source: string
  texte: string
  verdicts?: Verdicts
  onSaisir: (texte: string) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-lg border-2 border-line bg-surface-raised px-4 py-3 font-prose text-lg leading-relaxed text-ink">
        {source}
      </p>
      {verdicts ? (
        <p aria-label="Ta phrase" className="font-prose text-lg leading-loose text-ink">
          {typedWords(texte).map((mot, i) => {
            const juste = verdicts.get(i)
            return (
              <span key={i}>
                {i > 0 && ' '}
                {juste === undefined ? mot : <Verdict texte={mot} juste={juste} />}
              </span>
            )
          })}
        </p>
      ) : (
        <textarea
          {...SANS_CORRECTEUR}
          rows={2}
          aria-label="Ta phrase"
          placeholder="Écris la phrase transformée"
          value={texte}
          onChange={(e) => onSaisir(e.target.value)}
          onKeyDown={(e) => {
            // One sentence: Entrée checks it, as in a one-line field.
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            e.currentTarget.form?.requestSubmit()
          }}
          className="w-full resize-y rounded-md border-2 border-line bg-surface-page px-4 py-3 font-prose text-lg text-ink placeholder:text-ink-muted focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
      )}
    </div>
  )
}
