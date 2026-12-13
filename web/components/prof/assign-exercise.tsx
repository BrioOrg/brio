'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { assignerExercice, listerMesClasses, type ClasseInfo } from '@brio/api-client'
import { apiBaseUrl } from '@/lib/api-base-url'

const field =
  'mt-1 block w-full rounded-md border-2 border-line bg-surface-page px-3 py-2 text-ink focus:border-ink'

export function AssignExercise({
  id,
  titre,
  onClose,
}: {
  id: string
  titre: string
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const [classes, setClasses] = useState<ClasseInfo[] | null>(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  useEffect(() => {
    let active = true
    const modal = dialog.current
    modal?.showModal()
    listerMesClasses(apiBaseUrl())
      .then((items) => {
        if (active) setClasses(items)
      })
      .catch(() => {
        if (active) setError('Impossible de charger vos classes. Fermez puis réessayez.')
      })
    return () => {
      active = false
      modal?.close()
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const data = new FormData(event.currentTarget)
    const due = new Date(String(data.get('due')))
    if (!(due.getTime() > Date.now())) return setError('Choisissez une échéance à venir.')
    setSending(true)
    setError('')
    try {
      const assignment = await assignerExercice(apiBaseUrl(), {
        classeId: String(data.get('class')),
        exerciceId: id,
        titre,
        consigne: String(data.get('instructions')).trim() || undefined,
        echeanceAt: due.toISOString(),
      })
      router.push(`/prof/devoirs/${assignment}`)
    } catch {
      setError(
        'Impossible de donner cet exercice. Vérifiez la classe et l’échéance, puis réessayez.'
      )
      setSending(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        if (!sending) onClose()
      }}
      aria-labelledby="assign-title"
      className="m-auto w-full max-w-md rounded-xl border-2 border-line bg-surface-panel p-6 font-prose text-ink backdrop:bg-ink/40"
    >
      <form onSubmit={submit} className="space-y-4">
        <h2 id="assign-title" className="font-display text-xl font-extrabold">
          Donner un exercice
        </h2>
        <p className="break-words font-bold">{titre}</p>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        {!classes && !error && <p role="status">Chargement des classes…</p>}
        {classes?.length === 0 && (
          <Link href="/prof/classes" className="bip-action">
            Créer ma classe
          </Link>
        )}
        {!!classes?.length && (
          <>
            <label className="block">
              Classe
              <select
                name="class"
                required
                defaultValue={classes.length === 1 ? classes[0]?.id : ''}
                className={field}
              >
                <option value="">Choisir une classe</option>
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.libelle} ({item.niveauCode})
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              À rendre le
              <input required className={field} name="due" type="datetime-local" />
            </label>
            <label className="block">
              Consigne (facultatif)
              <textarea maxLength={4000} name="instructions" className={field} />
            </label>
            <p className="text-sm text-ink-muted">
              La classe reçoit la version actuelle de l’exercice. Vos prochaines modifications ne
              changeront pas ce devoir.
            </p>
          </>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button className="bip-action" type="button" disabled={sending} onClick={onClose}>
            Annuler
          </button>
          {!!classes?.length && (
            <button className="bip-action bip-primary" type="submit" disabled={sending}>
              {sending ? 'Envoi…' : 'Donner à la classe'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
