'use client'

import { splitWords } from '@brio/content'
import type { PassageToken } from '@brio/content'

/** What each picked word turned out to be; a missed word is never shown. */
export type VerdictMot = 'juste' | 'faux'

/** Groups what no line break may separate: « l’homme, » is two words and a comma, on one line. */
function groupes(passage: string): PassageToken[][] {
  const out: PassageToken[][] = [[]]
  for (const token of splitWords(passage)) {
    if (token.word !== undefined) {
      out[out.length - 1].push(token)
      continue
    }
    // A non-breaking space (« Oh ! ») keeps its neighbours together.
    for (const text of token.text.split(/([ \t\n]+)/)) {
      if (text === '') continue
      if (/^[ \t\n]/.test(text)) out.push([{ text }], [])
      else out[out.length - 1].push({ text })
    }
  }
  return out.filter((g) => g.length > 0)
}

/** The passage of a « pick-words » exercise (ADR 0060): every word is a toggle button. */
export function RepererMots({
  passage,
  choisis,
  verdicts,
  onBasculer,
}: {
  passage: string
  choisis: readonly number[]
  /** Set once the answer is checked: the words can no longer be changed. */
  verdicts?: ReadonlyMap<number, VerdictMot>
  onBasculer: (mot: number) => void
}) {
  return (
    <div
      role="group"
      aria-label="Mots du texte"
      className="whitespace-pre-line rounded-lg border-2 border-line bg-surface-panel p-4 font-prose text-lg leading-loose text-ink"
    >
      {groupes(passage).map((groupe, g) => (
        <span key={g} className={/^\s/.test(groupe[0].text) ? undefined : 'whitespace-nowrap'}>
          {groupe.map(({ text, word }, i) => {
            if (word === undefined) return <span key={i}>{text}</span>
            const choisi = choisis.includes(word)
            const verdict = verdicts?.get(word)
            const etat =
              verdict === 'juste'
                ? 'bg-surface-result-correct underline decoration-accent'
                : verdict === 'faux'
                  ? 'bg-surface-result-incorrect line-through decoration-feedback-incorrect'
                  : choisi
                    ? 'bg-accent-soft text-accent-ink underline decoration-accent'
                    : 'enabled:hover:bg-surface-raised'
            return (
              <button
                key={i}
                type="button"
                aria-pressed={choisi}
                disabled={verdicts !== undefined}
                onClick={() => onBasculer(word)}
                className={`rounded-sm decoration-2 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${etat}`}
              >
                {text}
                {verdict && (
                  <span className="sr-only">{verdict === 'juste' ? ' (juste)' : ' (en trop)'}</span>
                )}
              </button>
            )
          })}
        </span>
      ))}
    </div>
  )
}
