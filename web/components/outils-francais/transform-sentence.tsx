'use client'

import { useState } from 'react'
import {
  changedWords,
  plainText,
  TRANSFORMS,
  transformSentence,
  type Transform,
  type WorkshopSentence,
} from '@brio/content'

import { PillChoice, typo } from '@/components/outils/tool-parts'

const LABELS: Record<Transform, string> = {
  negative: 'Forme négative',
  question: 'Question',
  passive: 'Voix passive',
  number: 'Nombre du sujet',
}

/** The whole sentence, turned: every word that is new or that changed stands out. */
export function TransformSentence({ sentence }: { sentence: WorkshopSentence }) {
  const [transform, setTransform] = useState<Transform | null>(null)
  const source = plainText(sentence)
  const result = transform && transformSentence(sentence, transform)

  return (
    <div className="grid gap-4">
      <PillChoice
        label="Transformation"
        value={transform}
        options={TRANSFORMS.map((t) => ({ value: t, label: LABELS[t] }))}
        onChange={setTransform}
      />
      <div role="status" className="grid gap-2 text-ink empty:hidden">
        {result && (
          <>
            <p className="text-sm text-ink-muted">{source}</p>
            {result.text && (
              <p className="font-display text-xl leading-loose font-bold break-words">
                {changedWords(source, result.text).map((w, i) =>
                  w.changed ? (
                    <mark
                      key={i}
                      className="rounded-sm bg-tone-3-soft px-1 font-black text-ink underline decoration-2 underline-offset-4"
                    >
                      {w.text}
                    </mark>
                  ) : (
                    <span key={i}>{w.text}</span>
                  )
                )}
              </p>
            )}
            <p className="text-sm">{typo(result.message)}</p>
          </>
        )}
      </div>
    </div>
  )
}
