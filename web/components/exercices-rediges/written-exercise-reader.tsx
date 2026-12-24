'use client'

import { useEffect, useId, useRef, useState } from 'react'

import { RichTextRenderer } from '@/components/blocs/rich-text'
import { ChampFormule } from '@/components/maths/champ-formule'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/ui/panel'
import { useWrittenSubmission } from './use-written-submission'
import { WrittenExerciseComparison } from './written-exercise-comparison'
import {
  formatExerciseDeadline,
  getWrittenExercise,
  CRITERION_ANSWER_LIMIT,
  WRITTEN_PHOTO_MAX_BYTES,
  type WrittenExercise,
} from '@/lib/exercices-rediges'

const inputStyle =
  'w-full min-h-11 rounded-md border border-line bg-surface-raised px-3 py-2 font-mono text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
const fileStyle =
  'w-full rounded-md border border-line bg-surface-raised px-3 py-2 font-prose text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'

export function WrittenExerciseReader({
  initialExercise,
  preview = false,
}: {
  initialExercise: WrittenExercise
  preview?: boolean
}) {
  const { exercise, setExercise, busy, error, setError, submit } =
    useWrittenSubmission(initialExercise)
  const [answer, setAnswer] = useState('')
  const [photo, setPhoto] = useState<File>()
  const [photoError, setPhotoError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const helpId = useId()
  const errorId = useId()
  const photoHelpId = useId()
  const photoErrorId = useId()
  const reviewedByTeacher = exercise.modeCorrection === 'enseignant'
  const criterionFeedback = exercise.modeCorrection === 'ia'
  const acceptsPhoto = reviewedByTeacher && exercise.photoAutorisee
  const readyToSubmit = !photoError && (answer.trim() || (acceptsPhoto && photo))

  useEffect(() => {
    if (exercise.soumission?.retourIa?.etat !== 'en_attente') return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let attempts = 0

    async function refreshFeedback() {
      try {
        const current = await getWrittenExercise(exercise.id, undefined, controller.signal)
        if (controller.signal.aborted) return
        if (current.soumission?.retourIa?.etat !== 'en_attente') {
          setExercise(current)
          return
        }
      } catch {
        if (controller.signal.aborted) return
      }
      attempts += 1
      if (attempts < 32) timer = setTimeout(refreshFeedback, 2000)
    }

    timer = setTimeout(refreshFeedback, 1000)
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [exercise.id, exercise.soumission?.retourIa?.etat, setExercise])

  function changePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setError('')
    if (
      file &&
      (!['image/jpeg', 'image/png'].includes(file.type) ||
        file.size === 0 ||
        file.size > WRITTEN_PHOTO_MAX_BYTES)
    ) {
      event.target.value = ''
      setPhoto(undefined)
      setPhotoError('Choisis une photo JPEG ou PNG de 5 Mo maximum.')
      return
    }
    setPhoto(file)
    setPhotoError('')
  }

  function removePhoto() {
    if (fileInput.current) fileInput.current.value = ''
    setPhoto(undefined)
    setPhotoError('')
    setError('')
    fileInput.current?.focus()
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (preview || !readyToSubmit) return
    await submit(answer, acceptsPhoto ? photo : undefined)
  }

  return (
    <div
      className={
        exercise.soumission || exercise.cloture
          ? 'space-y-6'
          : 'grid items-start gap-6 lg:grid-cols-2'
      }
    >
      <Panel className="space-y-4 bg-surface-raised">
        <span className="inline-flex rounded-pill bg-mint px-3 py-1 text-sm font-extrabold text-on-tint">
          01 · Lire l’énoncé
        </span>
        {exercise.echeance && (
          <p className="font-prose text-sm text-ink-muted">
            {exercise.cloture ? 'Exercice clôturé le ' : 'À remettre avant le '}
            <time dateTime={exercise.echeance}>{formatExerciseDeadline(exercise.echeance)}</time>
          </p>
        )}
        <h2 className="bip-heading text-ink">Énoncé</h2>
        <p className="whitespace-pre-wrap break-words font-prose text-base leading-relaxed text-ink">
          <RichTextRenderer text={exercise.enonce} />
        </p>
      </Panel>

      {!exercise.soumission && !exercise.cloture && (
        <Panel className="border-2 border-ink">
          <form className="space-y-3" onSubmit={handleSubmit}>
            <span className="inline-flex rounded-pill bg-sun px-3 py-1 text-sm font-extrabold text-on-tint">
              02 · À toi de jouer
            </span>
            <h2 className="bip-heading text-ink">Ta réponse</h2>
            {reviewedByTeacher || criterionFeedback ? (
              <textarea
                aria-label="Ta réponse"
                aria-describedby={
                  [criterionFeedback && helpId, error && errorId].filter(Boolean).join(' ') ||
                  undefined
                }
                value={answer}
                onChange={(event) => {
                  setAnswer(event.target.value)
                  setError('')
                }}
                className={fileStyle}
                rows={8}
                maxLength={criterionFeedback ? CRITERION_ANSWER_LIMIT : 12000}
                disabled={busy}
              />
            ) : (
              <>
                <p id={helpId} className="font-prose text-sm text-ink-muted">
                  Écris une expression en x avec des nombres, des parenthèses et des puissances
                  entières positives ou nulles.
                </p>
                <ChampFormule
                  ariaLabel="Ta réponse"
                  value={answer}
                  onChange={(value) => {
                    setAnswer(value)
                    setError('')
                  }}
                  placeholder="Par exemple, 2(x + 1)"
                  inputClassName={inputStyle}
                  keyboard="polynomial"
                  maxLength={512}
                  champ={{ 'aria-describedby': error ? `${helpId} ${errorId}` : helpId }}
                />
              </>
            )}
            {criterionFeedback && (
              <p id={helpId} className="font-prose text-sm text-ink-muted">
                Écris ta réponse en 1 200 caractères maximum. Évite d’y mettre des informations
                personnelles.
              </p>
            )}
            {acceptsPhoto && (
              <div className="space-y-2">
                <label className="block space-y-1">
                  <span className="block font-prose text-sm font-semibold">
                    Photo de ta copie (facultative)
                  </span>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png"
                    className={fileStyle}
                    aria-describedby={photoError ? `${photoHelpId} ${photoErrorId}` : photoHelpId}
                    aria-invalid={!!photoError}
                    disabled={busy}
                    onChange={changePhoto}
                  />
                </label>
                <p id={photoHelpId} className="font-prose text-sm text-ink-muted">
                  Tu peux remettre une photo JPEG ou PNG de 5 Mo maximum, seule ou avec ton texte.
                </p>
                {photoError && (
                  <p id={photoErrorId} role="alert" className="font-prose text-sm text-danger">
                    {photoError}
                  </p>
                )}
                {(photo || photoError) && (
                  <Button type="button" variant="secondary" disabled={busy} onClick={removePhoto}>
                    Retirer la photo
                  </Button>
                )}
              </div>
            )}
            {error && (
              <p id={errorId} role="alert" className="font-prose text-sm text-danger">
                {error}
              </p>
            )}
            <Button type="submit" disabled={preview || !readyToSubmit} loading={busy}>
              Remettre ma réponse
            </Button>
          </form>
        </Panel>
      )}

      <div className="lg:col-span-2">
        <WrittenExerciseComparison exercise={exercise} />
      </div>
    </div>
  )
}
