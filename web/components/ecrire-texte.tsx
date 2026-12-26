'use client'

import { useEffect, useId, useRef, useState } from 'react'

import { RichTextRenderer } from '@/components/blocs/rich-text'
import { SANS_CORRECTEUR } from '@/components/reponse-ecrite'
import { Button } from '@/components/ui/button'
import { getMoi } from '@/lib/session'
import { lireTexte, retenirTexte } from '@/lib/texte-en-cours'

/** What a word processor counts: « l’ogre » and « -t-il » are not split. */
const compterMots = (texte: string) => (texte.match(/[\p{L}\p{N}][^\s]*/gu) ?? []).length

/**
 * A writing task the student checks alone (`writing`, ADR 0063): steps, a text, then a checklist
 * and an example. Nothing is sent and nothing is graded: no rule can judge the text, and the
 * screen says so by never giving a verdict.
 */
export function EcrireTexte({
  id,
  prompt,
  statement,
  steps,
  checklist,
  solution,
}: {
  id: string
  prompt: string
  statement?: string
  steps?: readonly string[]
  checklist: readonly string[]
  solution: string
}) {
  const [texte, setTexte] = useState('')
  const [relecture, setRelecture] = useState(false)
  const [exemple, setExemple] = useState(false)
  const [coches, setCoches] = useState<ReadonlySet<number>>(new Set())
  const [compteId, setCompteId] = useState<string | null>(null)
  const relectureRef = useRef<HTMLParagraphElement>(null)
  const exempleRef = useRef<HTMLParagraphElement>(null)
  const saisieId = useId()

  // The text comes back after a reload, to the account that wrote it: a computer is shared.
  useEffect(() => {
    let vivant = true
    getMoi()
      .then((moi) => {
        if (!vivant || !moi) return
        setCompteId(moi.id)
        const garde = lireTexte(moi.id, window.location.pathname, id)
        if (garde) setTexte((courant) => courant || garde)
      })
      .catch(() => {})
    return () => {
      vivant = false
    }
  }, [id])

  useEffect(() => {
    if (compteId) retenirTexte(compteId, window.location.pathname, id, texte)
  }, [compteId, id, texte])

  useEffect(() => {
    if (relecture) relectureRef.current?.focus()
  }, [relecture])
  useEffect(() => {
    if (exemple) exempleRef.current?.focus()
  }, [exemple])

  const mots = compterMots(texte)

  return (
    <div id={id} className="rounded-xl border-2 border-line bg-surface-panel p-5">
      <p className="mb-2 font-display text-lg font-extrabold text-ink-muted">Écriture</p>
      <p className="mb-3 font-prose text-base leading-relaxed text-ink group-data-[chapitre-mode=interactif]/mode:font-display group-data-[chapitre-mode=interactif]/mode:text-2xl group-data-[chapitre-mode=interactif]/mode:font-extrabold">
        <RichTextRenderer text={prompt} />
      </p>
      {statement && (
        <p className="mb-3 whitespace-pre-line font-prose text-sm leading-relaxed text-ink-muted">
          <RichTextRenderer text={statement} />
        </p>
      )}

      {steps && steps.length > 0 && (
        <div className="mb-4 rounded-lg border border-line bg-surface-raised p-4">
          <p className="mb-2 font-display text-sm font-extrabold text-ink">Étape par étape</p>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 font-prose text-sm leading-relaxed text-ink">
            {steps.map((etape, i) => (
              <li key={i}>
                <RichTextRenderer text={etape} />
              </li>
            ))}
          </ol>
        </div>
      )}

      <label htmlFor={saisieId} className="mb-1 block font-prose text-sm font-semibold text-ink">
        Ton texte
      </label>
      <textarea
        id={saisieId}
        rows={8}
        {...SANS_CORRECTEUR}
        autoCapitalize="sentences"
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        aria-describedby={`${saisieId}-aide`}
        className="block w-full resize-y rounded-md border-2 border-line bg-surface-page px-3 py-2.5 font-prose text-base leading-relaxed text-ink focus:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      <div className="mt-1.5 flex flex-wrap justify-between gap-x-4 font-prose text-sm text-ink-muted">
        <p id={`${saisieId}-aide`}>
          Ton texte n’est envoyé à personne. Pour le garder, recopie-le dans ton cahier.
        </p>
        <p>{mots > 1 ? `${mots} mots` : `${mots} mot`}</p>
      </div>

      {!relecture && (
        <Button
          onClick={() => setRelecture(true)}
          disabled={mots === 0}
          className="mt-4 w-full sm:w-auto"
        >
          J’ai fini, je me relis
        </Button>
      )}

      {relecture && (
        <div className="mt-5 border-t border-line pt-4">
          <p
            ref={relectureRef}
            tabIndex={-1}
            className="font-display text-lg font-extrabold text-ink focus:outline-none"
          >
            Relis ton texte
          </p>
          <p className="mb-3 font-prose text-sm text-ink-muted">
            Coche ce que tu as vérifié. Tu peux encore corriger ton texte.
          </p>
          <ul className="flex flex-col gap-1">
            {checklist.map((point, i) => (
              <li key={i}>
                <label className="flex min-h-11 items-center gap-3 font-prose text-base leading-relaxed text-ink">
                  <input
                    type="checkbox"
                    checked={coches.has(i)}
                    onChange={() =>
                      setCoches((avant) => {
                        const apres = new Set(avant)
                        if (!apres.delete(i)) apres.add(i)
                        return apres
                      })
                    }
                    className="h-5 w-5 shrink-0 accent-accent"
                  />
                  <span>
                    <RichTextRenderer text={point} />
                  </span>
                </label>
              </li>
            ))}
          </ul>

          {exemple ? (
            <div className="mt-4 rounded-lg border border-line bg-surface-raised p-4">
              <p
                ref={exempleRef}
                tabIndex={-1}
                className="mb-1 font-display text-lg font-extrabold text-accent-ink focus:outline-none"
              >
                Un exemple de texte
              </p>
              <p className="mb-3 font-prose text-sm text-ink-muted">
                Le tien est différent, et c’est normal. Compare la façon de faire.
              </p>
              <p className="whitespace-pre-line font-prose text-base leading-relaxed text-ink">
                <RichTextRenderer text={solution} />
              </p>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setExemple(true)} className="mt-4">
              Voir un exemple
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
