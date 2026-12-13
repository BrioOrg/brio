'use client'

import { listerMesCours, type CoursResume } from '@brio/api-client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { ChampFormule } from '@/components/maths/champ-formule'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/ui/panel'
import { EmptyState } from '@/components/ui/empty-state'
import { TextInput } from '@/components/ui/text-input'
import { apiBaseUrl } from '@/lib/api-base-url'
import {
  closeWrittenExercise,
  formatExerciseDeadline,
  listTeacherWrittenExercises,
  publishWrittenExercise,
  saveWrittenExercise,
  writtenExerciseErrorMessage,
  type TeacherWrittenExercise,
  type WrittenExerciseDraft,
  type WrittenCorrectionKey,
} from '@/lib/exercices-rediges'
import { CorrectionKeyFields, emptyCorrectionKey } from './correction-key-fields'
import { WrittenExerciseReader } from './written-exercise-reader'
import { WrittenExerciseReviews } from './written-exercise-reviews'

const fieldStyle =
  'w-full rounded-md border border-line bg-surface-raised px-3 py-2 font-prose text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:bg-surface-panel'

type BuilderForm = Omit<
  WrittenExerciseDraft,
  | 'echeance'
  | 'modeCorrection'
  | 'photoAutorisee'
  | 'reponseAttendue'
  | 'copieModele'
  | 'cleCorrection'
> & {
  deadlineLocal: string
  modeCorrection: NonNullable<WrittenExerciseDraft['modeCorrection']>
  cleCorrection: WrittenCorrectionKey
  photoAutorisee: boolean
  reponseAttendue: string
  copieModele: string
}

const blankForm: BuilderForm = {
  coursId: '',
  titre: '',
  enonce: '',
  reponseAttendue: '',
  corrige: '',
  modeCorrection: 'automatique',
  cleCorrection: emptyCorrectionKey,
  photoAutorisee: false,
  copieModele: '',
  deadlineLocal: '',
}

function formFromExercise(exercise: TeacherWrittenExercise): BuilderForm {
  const deadline = exercise.echeance ? new Date(exercise.echeance) : null
  // datetime-local shows the teacher's local wall time. The API stores the instant as UTC.
  const local = deadline
    ? new Date(deadline.getTime() - deadline.getTimezoneOffset() * 60_000)
    : null
  return {
    coursId: exercise.coursId,
    titre: exercise.titre,
    enonce: exercise.enonce,
    reponseAttendue: exercise.reponseAttendue ?? '',
    corrige: exercise.corrige,
    modeCorrection: exercise.modeCorrection ?? 'automatique',
    cleCorrection: exercise.cleCorrection ?? emptyCorrectionKey,
    photoAutorisee: exercise.photoAutorisee ?? false,
    copieModele: exercise.copieModele ?? '',
    deadlineLocal: local?.toISOString().slice(0, 16) ?? '',
  }
}

export function WrittenExerciseBuilder() {
  const [catalogue, setCatalogue] = useState<{
    courses: CoursResume[]
    exercises: TeacherWrittenExercise[]
  } | null>(null)
  const [form, setForm] = useState<BuilderForm | null>(null)
  const [selectedId, setSelectedId] = useState<string>()
  const [preview, setPreview] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([listerMesCours(apiBaseUrl()), listTeacherWrittenExercises(controller.signal)])
      .then(([courses, exercises]) => {
        if (!controller.signal.aborted) {
          setCatalogue({ courses, exercises })
          const requested = exercises.find((e) => e.id === location.hash.slice(1))
          if (requested) {
            setSelectedId(requested.id)
            setForm(formFromExercise(requested))
          }
          setError('')
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(writtenExerciseErrorMessage(cause, 'Impossible de charger les exercices.'))
        }
      })
    return () => controller.abort()
  }, [loadAttempt])

  const selected = catalogue?.exercises.find((exercise) => exercise.id === selectedId)
  const published = selected?.publie === true
  const reviewedByTeacher = form?.modeCorrection === 'enseignant'
  const criterionFeedback = form?.modeCorrection === 'ia'

  function selectExercise(exercise?: TeacherWrittenExercise) {
    setSelectedId(exercise?.id)
    setForm(
      exercise
        ? formFromExercise(exercise)
        : {
            ...blankForm,
            coursId: catalogue?.courses.length === 1 ? (catalogue.courses[0].id ?? '') : '',
          }
    )
    setPreview(false)
    setConfirmClose(false)
    setNotice('')
    setError('')
  }

  function change(patch: Partial<BuilderForm>) {
    setForm((current) => {
      if (!current) return current
      if ('enonce' in patch || 'corrige' in patch || 'coursId' in patch) {
        return {
          ...current,
          ...patch,
          cleCorrection: { ...current.cleCorrection, confirmee: false },
        }
      }
      return { ...current, ...patch }
    })
    setError('')
    setNotice('')
  }

  function applyExercise(exercise: TeacherWrittenExercise) {
    setCatalogue(
      (current) =>
        current && {
          ...current,
          exercises: [exercise, ...current.exercises.filter(({ id }) => id !== exercise.id)],
        }
    )
    setSelectedId(exercise.id)
    setForm(formFromExercise(exercise))
  }

  async function save(publish: boolean) {
    if (!form || busy || published || !form.coursId) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { deadlineLocal, ...fields } = form
      const echeance = deadlineLocal ? new Date(deadlineLocal).toISOString() : null
      const saved = await saveWrittenExercise(
        {
          ...fields,
          echeance,
          reponseAttendue: fields.modeCorrection === 'automatique' ? fields.reponseAttendue : '',
          cleCorrection: criterionFeedback
            ? {
                ...fields.cleCorrection,
                extraitLecon: fields.cleCorrection.extraitLecon?.trim() || null,
                criteres: fields.cleCorrection.criteres.map(({ attendu, variantes }) => ({
                  attendu: attendu.trim(),
                  variantes: variantes.map((variant) => variant.trim()).filter(Boolean),
                })),
              }
            : null,
          copieModele: reviewedByTeacher ? fields.copieModele.trim() || null : null,
          photoAutorisee: reviewedByTeacher && fields.photoAutorisee,
        },
        selectedId
      )
      applyExercise(saved)
      if (publish) {
        const exercise = await publishWrittenExercise(saved.id)
        applyExercise(exercise)
        setNotice('Exercice publié dans la leçon.')
      } else {
        setNotice('Brouillon enregistré.')
      }
    } catch (cause) {
      setError(
        writtenExerciseErrorMessage(
          cause,
          publish
            ? 'Impossible de publier l’exercice. Vérifie les champs.'
            : 'Impossible d’enregistrer le brouillon.'
        )
      )
    } finally {
      setBusy(false)
    }
  }

  async function close() {
    if (!selected || busy || !confirmClose) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      applyExercise(await closeWrittenExercise(selected.id))
      setConfirmClose(false)
      setNotice('Exercice clôturé. Le corrigé est disponible.')
    } catch (cause) {
      setError(writtenExerciseErrorMessage(cause, 'Impossible de clôturer cet exercice.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="bip-width space-y-5 py-6 font-prose text-ink sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/prof#exercices" className="font-bold hover:underline">
            Retour à ma bibliothèque
          </Link>
          <h1 className="bip-display">Publications et copies</h1>
        </div>
        {catalogue && catalogue.courses.length > 0 && (
          <Button type="button" disabled={busy} onClick={() => selectExercise()}>
            Nouvel exercice
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm font-semibold text-ink">
          {notice}
        </p>
      )}

      {!catalogue &&
        (error ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setError('')
              setLoadAttempt((attempt) => attempt + 1)
            }}
          >
            Réessayer
          </Button>
        ) : (
          <p role="status" className="text-sm text-ink-muted">
            Chargement des exercices…
          </p>
        ))}

      {catalogue && catalogue.courses.length === 0 && (
        <Panel className="space-y-3">
          <p>Créez d’abord une leçon dans « Ma bibliothèque » pour y rattacher un exercice.</p>
          <Link href="/prof" className="font-semibold text-accent-ink underline">
            Ma bibliothèque
          </Link>
        </Panel>
      )}

      {catalogue && catalogue.courses.length > 0 && catalogue.exercises.length === 0 && !form && (
        <EmptyState
          icon="pencil-simple"
          title="Aucun exercice rédigé"
          description="Créez-en un avec « Nouvel exercice »."
        />
      )}

      {catalogue && catalogue.exercises.length > 0 && (
        <Panel className="space-y-2">
          <h2 className="font-display text-lg font-extrabold">Vos exercices</h2>
          <ul className="flex flex-wrap gap-2">
            {catalogue.exercises.map((exercise) => (
              <li key={exercise.id}>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  aria-pressed={exercise.id === selectedId}
                  disabled={busy}
                  onClick={() => selectExercise(exercise)}
                >
                  {exercise.titre || 'Brouillon sans titre'}
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {catalogue && form && (
        <Panel className="space-y-4">
          <h2 className="font-display text-lg font-extrabold">
            {published ? 'Exercice publié' : 'Brouillon'}
          </h2>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              void save(false)
            }}
          >
            <fieldset className="space-y-4" disabled={published || busy}>
              <label className="block space-y-1">
                <span className="block text-sm font-semibold">Leçon</span>
                <select
                  className={fieldStyle}
                  required
                  value={form.coursId}
                  onChange={(event) => change({ coursId: event.target.value })}
                >
                  <option value="">Choisir une leçon</option>
                  {catalogue.courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.titre}
                    </option>
                  ))}
                </select>
              </label>
              <TextInput
                label="Titre"
                maxLength={160}
                value={form.titre}
                onChange={(event) => change({ titre: event.target.value })}
              />
              <label className="block space-y-1">
                <span className="block text-sm font-semibold">Énoncé</span>
                <textarea
                  className={fieldStyle}
                  maxLength={criterionFeedback ? 1500 : 8000}
                  rows={4}
                  value={form.enonce}
                  onChange={(event) => change({ enonce: event.target.value })}
                />
              </label>
              <label className="block space-y-1">
                <span className="block text-sm font-semibold">Mode de correction</span>
                <select
                  className={fieldStyle}
                  value={form.modeCorrection}
                  onChange={(event) =>
                    change({
                      modeCorrection: event.target.value as BuilderForm['modeCorrection'],
                    })
                  }
                >
                  <option value="automatique">Automatique</option>
                  <option value="enseignant">Par l’enseignant</option>
                  <option value="ia">Assistée par IA</option>
                </select>
              </label>
              {form.modeCorrection === 'automatique' && (
                <div className="space-y-1">
                  <p className="text-sm font-semibold">Réponse attendue</p>
                  <ChampFormule
                    ariaLabel="Réponse attendue"
                    keyboard="polynomial"
                    maxLength={512}
                    value={form.reponseAttendue}
                    onChange={(value) => change({ reponseAttendue: value })}
                    inputClassName={fieldStyle}
                  />
                  <p className="text-sm text-ink-muted">
                    Le correcteur accepte les expressions polynomiales équivalentes en x.
                  </p>
                </div>
              )}
              <label className="block space-y-1">
                <span className="block text-sm font-semibold">
                  {reviewedByTeacher ? 'Grille de correction' : 'Corrigé'}
                </span>
                <textarea
                  className={fieldStyle}
                  maxLength={8000}
                  rows={4}
                  value={form.corrige}
                  onChange={(event) => change({ corrige: event.target.value })}
                  placeholder={
                    reviewedByTeacher
                      ? 'Indiquez les critères attendus et des exemples.'
                      : undefined
                  }
                />
              </label>
              {criterionFeedback && (
                <CorrectionKeyFields
                  value={form.cleCorrection}
                  onChange={(cleCorrection) => change({ cleCorrection })}
                />
              )}
              {reviewedByTeacher && (
                <>
                  <label className="block space-y-1">
                    <span className="block text-sm font-semibold">Copie modèle (facultatif)</span>
                    <textarea
                      className={fieldStyle}
                      maxLength={12000}
                      rows={4}
                      value={form.copieModele}
                      onChange={(event) => change({ copieModele: event.target.value })}
                    />
                  </label>
                  <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      className="accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      checked={form.photoAutorisee}
                      onChange={(event) => change({ photoAutorisee: event.target.checked })}
                    />
                    Autoriser une photo
                  </label>
                </>
              )}
              <TextInput
                type="datetime-local"
                label="Échéance"
                value={form.deadlineLocal}
                onChange={(event) => change({ deadlineLocal: event.target.value })}
              />
              <p className="text-sm text-ink-muted">
                Laissez vide pour un entraînement sans échéance. La date est saisie dans l’heure
                locale de cet appareil.
              </p>
            </fieldset>

            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={!form.enonce.trim() || busy}
                aria-expanded={preview}
                onClick={() => setPreview((show) => !show)}
              >
                {preview ? 'Masquer l’aperçu' : 'Prévisualiser'}
              </Button>
              {!published && (
                <>
                  <Button type="submit" variant="secondary" disabled={!form.coursId} loading={busy}>
                    Enregistrer le brouillon
                  </Button>
                  {selected && (
                    <Button
                      type="button"
                      disabled={!form.coursId}
                      loading={busy}
                      onClick={() => void save(true)}
                    >
                      Publier
                    </Button>
                  )}
                </>
              )}
              {published && selected.echeance && !selected.cloture && !confirmClose && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setConfirmClose(true)}
                >
                  Clôturer maintenant
                </Button>
              )}
            </div>
          </form>
          {confirmClose && (
            <div className="space-y-3">
              <p>
                Après la clôture, les élèves pourront voir le corrigé même sans avoir remis de
                réponse.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="destructive"
                  loading={busy}
                  onClick={() => void close()}
                >
                  Confirmer la clôture
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setConfirmClose(false)}
                >
                  Annuler
                </Button>
              </div>
            </div>
          )}
          {selected?.cloture && selected.echeance && (
            <p className="text-sm text-ink-muted">
              Clôturé le {formatExerciseDeadline(selected.echeance)}.
            </p>
          )}
        </Panel>
      )}

      {published && selected.modeCorrection === 'enseignant' && (
        <WrittenExerciseReviews key={selected.id} exerciseId={selected.id} />
      )}

      {preview && form && (
        <section aria-label="Aperçu élève" className="space-y-3">
          <h2 className="font-display text-lg font-extrabold">Aperçu élève</h2>
          {form.titre && <p className="font-display text-xl font-extrabold">{form.titre}</p>}
          <WrittenExerciseReader
            key={`${selectedId ?? 'draft'}:${form.enonce}:${form.modeCorrection}:${form.photoAutorisee}`}
            preview
            initialExercise={{
              id: selectedId ?? 'preview',
              version: selected?.version ?? 1,
              titre: form.titre,
              enonce: form.enonce,
              cloture: false,
              modeCorrection: form.modeCorrection,
              photoAutorisee: reviewedByTeacher && form.photoAutorisee,
            }}
          />
        </section>
      )}
    </main>
  )
}
