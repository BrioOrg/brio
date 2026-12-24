'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'

import { RichTextRenderer } from '@/components/blocs/rich-text'
import { ApercuKatex } from '@/components/maths/apercu-katex'
import { ChampFormule } from '@/components/maths/champ-formule'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import type { WrittenExercise } from '@/lib/exercices-rediges'
import { SceneExercice } from './scenes'
import { useWrittenSubmission } from './use-written-submission'

const barLink = 'inline-flex min-h-11 min-w-11 items-center gap-2 rounded-sm font-extrabold'

type Props = {
  initialExercise: WrittenExercise
  returnHref: string
  returnLabel: string
  lessonHref: string
  lessonTitle?: string
  /** What the teacher said about it, when the exercise is opened from a homework. */
  children?: React.ReactNode
}

/**
 * A standalone Brio exercise, « La scène » (ADR 0057): the statement and its drawing fill the
 * screen, without the app's navigation, and the answer sits on a sheet below. Once handed in, the
 * same sheet holds the result and the solution.
 */
export function SceneExercise({
  initialExercise,
  returnHref,
  returnLabel,
  lessonHref,
  lessonTitle,
  children,
}: Props) {
  const { exercise, busy, error, setError, submit } = useWrittenSubmission(initialExercise)
  const [answer, setAnswer] = useState('')
  const helpId = useId()
  const errorId = useId()

  return (
    <main data-plein-ecran className="bip-mint min-h-screen pb-8 text-ink">
      <nav
        aria-label="Exercice"
        className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-6"
      >
        <Link
          href={returnHref}
          aria-label="Quitter l’exercice"
          className={`${barLink} justify-center`}
        >
          <Icon name="x" size={24} />
        </Link>
        <Link
          href={lessonHref}
          aria-label={lessonTitle ? `Revoir le cours : ${lessonTitle}` : undefined}
          className={`${barLink} px-2 underline underline-offset-4`}
        >
          <Icon name="book-open" size={20} />
          Revoir le cours
        </Link>
      </nav>

      <div className="bip-width grid gap-6 [--bip-width:72rem]">
        {children}
        <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-10">
          <div className="grid min-w-0 gap-4">
            <h1 className="bip-display text-balance break-words">{exercise.titre}</h1>
            <p className="whitespace-pre-wrap break-words font-prose text-xl leading-relaxed">
              <RichTextRenderer text={exercise.enonce} />
            </p>
          </div>
          <div className="grid min-w-0 justify-items-center">
            <SceneExercice name={exercise.scene} />
          </div>
        </div>

        {exercise.soumission ? (
          <Correction
            exercise={exercise}
            justSubmitted={!initialExercise.soumission}
            returnHref={returnHref}
            returnLabel={returnLabel}
          />
        ) : (
          <form
            className="bip-card grid gap-3 bg-surface-panel p-4 sm:p-6"
            onSubmit={(event) => {
              event.preventDefault()
              if (answer.trim()) void submit(answer)
            }}
          >
            <h2 className="bip-heading">Ta réponse</h2>
            <div className="grid items-start gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0 [&_[role=group]]:border-0 [&_[role=group]]:p-0 [&_[role=group]]:shadow-none [&_[role=group]_button]:h-11 [&_[role=group]_button]:min-w-11 [&_[role=group]_button]:border-2 [&_[role=group]_button]:border-ink">
                <ChampFormule
                  ariaLabel="Ta réponse"
                  value={answer}
                  onChange={(value) => {
                    setAnswer(value)
                    setError('')
                  }}
                  placeholder="Écris ici"
                  inputClassName="h-16 w-full rounded-md border-2 border-ink bg-lemon px-4 font-mono text-2xl font-bold text-ink placeholder:text-ink-muted"
                  keyboard="polynomial"
                  maxLength={512}
                  champ={{ 'aria-describedby': error ? `${helpId} ${errorId}` : helpId }}
                />
              </div>
              <Button type="submit" size="lg" disabled={!answer.trim()} loading={busy}>
                Remettre ma réponse
              </Button>
            </div>
            {error && (
              <p id={errorId} role="alert" className="font-prose font-semibold text-danger">
                {error}
              </p>
            )}
            <p id={helpId} className="font-prose text-sm">
              Écris une expression en x. Tu la remets une seule fois. Le corrigé s’ouvre juste
              après.
            </p>
          </form>
        )}
      </div>
    </main>
  )
}

function Correction({
  exercise,
  justSubmitted,
  returnHref,
  returnLabel,
}: {
  exercise: WrittenExercise
  justSubmitted: boolean
  returnHref: string
  returnLabel: string
}) {
  const sheet = useRef<HTMLElement>(null)
  const { soumission, etapesCorrige, corrige } = exercise
  const correct = soumission?.correct === true

  // The form that held the focus is gone: hand it to the result.
  useEffect(() => {
    if (justSubmitted) sheet.current?.focus()
  }, [justSubmitted])

  return (
    <section
      ref={sheet}
      tabIndex={-1}
      aria-label="Ta réponse et le corrigé"
      className="bip-card grid gap-5 bg-surface-panel p-4 focus:outline-none sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <p
          className={`bip-title px-4 py-2 ${correct ? '-rotate-6 rounded-md border-4 border-spark' : 'rounded-pill bg-apricot'}`}
        >
          {correct ? 'Bien vu !' : 'Pas tout à fait'}
        </p>
        <div className="min-w-0">
          <h2 className="font-extrabold">Ta réponse</h2>
          <div className="text-2xl">
            <ApercuKatex latex={soumission?.reponse ?? ''} displayMode={false} />
          </div>
        </div>
        <Link href={returnHref} className="bip-action bip-primary sm:ml-auto">
          {returnLabel}
        </Link>
      </div>
      {corrige && (
        <div className="grid gap-4 border-t-2 border-dashed border-ink pt-5">
          <h2 className="bip-heading">Corrigé</h2>
          {etapesCorrige?.length ? (
            <ol className="grid gap-5 md:auto-cols-fr md:grid-flow-col">
              {etapesCorrige.map(({ texte, formule }) => (
                <li key={formule} className="flex min-w-0 flex-col justify-between gap-2">
                  <span className="font-prose">{texte}</span>
                  <span className="overflow-x-auto text-2xl">
                    <RichTextRenderer text={`$${formule}$`} />
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="whitespace-pre-wrap break-words font-prose leading-relaxed">
              <RichTextRenderer text={corrige} />
            </p>
          )}
        </div>
      )}
    </section>
  )
}
