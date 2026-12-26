'use client'

import { Fragment, useId, useState } from 'react'
import { linkedRange, markGlossary, parseRichText } from '@brio/content'
import type { ExtractLink, ExtractSpec, GlossaryEntry } from '@brio/content'

import { RichTextRenderer, RichTextSpan } from '@/components/blocs/rich-text'

/**
 * A text extract (ADR 0059): numbered paragraphs, verses or replies, then its source. A word of the
 * glossary is a button that opens its meaning right under the passage, so the text never moves away.
 * `link` highlights the passages a question is about.
 */
export function Extrait({
  id,
  spec,
  link,
}: {
  id?: string
  spec: ExtractSpec
  link?: ExtractLink
}) {
  const base = useId()
  const [open, setOpen] = useState<{ passage: number; entry: GlossaryEntry } | null>(null)
  const glossary = spec.glossary ?? []
  const range = link && link.from !== undefined ? linkedRange(link, spec.passages.length) : null

  return (
    <figure
      id={id}
      className="rounded-xl border-2 border-line bg-surface-panel p-4 text-ink sm:p-6"
    >
      {spec.title && <p className="mb-3 font-display text-lg font-extrabold">{spec.title}</p>}
      <ol className={spec.layout === 'verse' ? 'space-y-1' : 'space-y-3'}>
        {spec.passages.map((passage, i) => {
          const number = i + 1
          const linked = range !== null && number >= range.from && number <= range.to
          const definitionId = `${base}-${number}`
          const shown = open?.passage === i ? open.entry : null
          return (
            <li
              key={i}
              className={`flex gap-3 rounded-sm font-prose text-base leading-relaxed ${
                linked ? 'bg-warning/25' : ''
              } ${passage.stanza ? 'mt-5!' : ''}`}
            >
              <span className="w-6 shrink-0 select-none text-right font-display text-xs leading-relaxed text-ink-muted">
                {number}
              </span>
              <div className="min-w-0 flex-1">
                {passage.speaker && (
                  <span className="mr-2 font-display text-sm font-extrabold">
                    {passage.speaker}
                  </span>
                )}
                {parseRichText(passage.text).map((token, j) =>
                  token.kind === 'text' ? (
                    <Fragment key={j}>
                      {markGlossary(token.value, glossary).map(({ text, entry }, k) =>
                        entry ? (
                          <button
                            key={k}
                            type="button"
                            aria-expanded={shown === entry}
                            aria-controls={definitionId}
                            onClick={() => setOpen(shown === entry ? null : { passage: i, entry })}
                            className="rounded-xs underline decoration-accent decoration-dotted decoration-2 underline-offset-4 hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          >
                            {text}
                          </button>
                        ) : (
                          <Fragment key={k}>{text}</Fragment>
                        )
                      )}
                    </Fragment>
                  ) : (
                    <RichTextSpan key={j} token={token} />
                  )
                )}
                <div id={definitionId} role="status">
                  {shown && (
                    <p className="my-2 rounded-md bg-accent-soft px-3 py-2 text-sm text-ink print:hidden">
                      <strong className="font-bold">{shown.term}</strong> :{' '}
                      <RichTextRenderer text={shown.definition} />
                    </p>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <figcaption className="mt-4 border-t border-line pt-3 text-right font-prose text-sm text-ink-muted">
        {spec.author}, <cite>{spec.work}</cite>
        {spec.date && `, ${spec.date}`}
        {spec.edition && <span className="block text-xs">{spec.edition}</span>}
      </figcaption>
      {glossary.length > 0 && (
        <dl className="mt-3 hidden font-prose text-sm print:block">
          {glossary.map((g) => (
            <div key={g.term}>
              <dt className="inline font-bold">{g.term}</dt> :{' '}
              <dd className="inline">
                <RichTextRenderer text={g.definition} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </figure>
  )
}
