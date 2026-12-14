'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'

import {
  listerSalons,
  messagesDuSalon,
  publierDansSalon,
  signalerMessageSalon,
  type SalonMessageVue,
  type SalonVue,
} from '@brio/api-client'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Skeleton } from '@/components/ui/skeleton'
import { TextInput } from '@/components/ui/text-input'
import { horodatage, messageErreur } from '@/components/messagerie/messagerie-format'
import { apiBaseUrl } from '@/lib/api-base-url'

const MESSAGE_MAX = 2000
const SalonDialog = createContext<HTMLDialogElement | null>(null)

/**
 * The class salon (F6b, ADR 0033): the group chat of the student's class, where the teacher and
 * every classmate write. Asynchronous by design — an "Actualiser" button and a reload after each
 * message, no live updates. The teacher opens the salon; until then, there is nothing to show.
 */
export function SalonClasse({ classeId }: { classeId: string }) {
  const [salons, setSalons] = useState<SalonVue[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    let vivant = true
    listerSalons(apiBaseUrl())
      .then((ss) => {
        if (vivant) setSalons(ss)
      })
      .catch((e) => {
        if (vivant) setErreur(messageErreur(e, 'Impossible de charger le salon.'))
      })
    return () => {
      vivant = false
    }
  }, [])

  const salon = salons?.find((s) => s.classeId === classeId)
  if (!salon) {
    return (
      <section
        aria-label="Salon"
        className="rounded-xl border-2 border-line bg-surface-panel p-4 sm:p-5"
      >
        <h2 className="bip-heading mb-3 text-ink">Salon</h2>
        {erreur ? (
          <p role="alert" className="font-prose text-sm text-danger">
            {erreur}
          </p>
        ) : salons === null ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <p className="font-prose text-sm text-ink-muted">
            Ton professeur n’a pas encore ouvert le salon de la classe. Reviens un peu plus tard.
          </p>
        )}
      </section>
    )
  }
  return <Salon key={salon.id} salon={salon} />
}

function Salon({ salon }: { salon: SalonVue }) {
  const [messages, setMessages] = useState<SalonMessageVue[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const messagesRef = useRef<HTMLUListElement | null>(null)
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const agrandirRef = useRef<HTMLButtonElement | null>(null)
  const [pleinEcran, setPleinEcran] = useState(false)

  function basculerPleinEcran() {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.close()
    if (pleinEcran) {
      dialog.show()
      setPleinEcran(false)
      agrandirRef.current?.focus()
    } else {
      dialog.showModal()
      setPleinEcran(true)
      agrandirRef.current?.focus()
    }
  }

  const charger = useCallback(async () => {
    try {
      setMessages(await messagesDuSalon(apiBaseUrl(), salon.id))
      setErreur(null)
    } catch (e) {
      setErreur(messageErreur(e, 'Impossible de charger les messages.'))
    }
  }, [salon.id])

  useEffect(() => {
    setMessages(null)
    void charger()
  }, [charger])

  useEffect(() => {
    // Keep scrolling inside the widget; never pull the page away from the homework.
    const list = messagesRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages])

  return (
    <dialog
      ref={dialogRef}
      open
      role={pleinEcran ? 'dialog' : 'region'}
      aria-modal={pleinEcran || undefined}
      aria-label={salon.titre}
      onCancel={(event) => {
        event.preventDefault()
        basculerPleinEcran()
      }}
      className={[
        'm-0 flex w-full max-w-none flex-col overflow-hidden border-2 border-ink bg-surface-panel text-ink',
        pleinEcran ? 'fixed inset-0 z-50 h-dvh max-h-none' : 'relative rounded-xl',
      ].join(' ')}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-on-tint bg-sun p-4 text-on-tint sm:px-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-md bg-on-tint text-sun">
            <Icon name="chat-circle" size={24} weight="bold" />
          </span>
          <h2 className="bip-heading">Salon</h2>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void charger()}
            className="inline-flex min-h-10 items-center gap-2 rounded-pill px-3 font-prose text-sm font-extrabold hover:bg-on-tint/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-tint"
          >
            <Icon name="arrow-clockwise" size={18} weight="bold" />
            Actualiser
          </button>
          <button
            ref={agrandirRef}
            type="button"
            title={pleinEcran ? 'Réduire le salon' : 'Agrandir le salon en plein écran'}
            aria-label={pleinEcran ? 'Réduire le salon' : 'Agrandir le salon en plein écran'}
            onClick={basculerPleinEcran}
            className="grid size-10 place-items-center rounded-md border-2 border-on-tint hover:bg-on-tint/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-tint"
          >
            <Icon name={pleinEcran ? 'corners-in' : 'corners-out'} size={20} weight="bold" />
          </button>
        </div>
      </header>
      <div
        className={`mx-auto flex w-full min-h-0 flex-col gap-4 p-4 sm:p-5 ${pleinEcran ? 'max-w-3xl flex-1' : ''}`}
      >
        {erreur && (
          <p role="alert" className="font-prose text-sm text-danger">
            {erreur}
          </p>
        )}

        {messages === null && !erreur && <Skeleton className="h-24 w-full" />}

        <SalonDialog.Provider value={dialogRef.current}>
          {messages !== null && (
            <>
              {messages.length === 0 ? (
                <p className={`font-prose text-sm text-ink-muted ${pleinEcran ? 'flex-1' : ''}`}>
                  Personne n’a encore écrit. Lance la discussion !
                </p>
              ) : (
                <ul
                  ref={messagesRef}
                  aria-label="Messages de la classe"
                  tabIndex={0}
                  className={`flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${pleinEcran ? 'flex-1' : 'max-h-96'}`}
                >
                  {messages.map((m) => (
                    <li key={m.id} className={`shrink-0 ${m.estMoi ? 'ml-6' : ''}`}>
                      <Message message={m} />
                    </li>
                  ))}
                </ul>
              )}

              <Composer salonId={salon.id} onEnvoye={charger} />
            </>
          )}
        </SalonDialog.Provider>
      </div>
    </dialog>
  )
}

function Message({ message: m }: { message: SalonMessageVue }) {
  const professeur = m.estEnseignant
  return (
    <article
      className={[
        'flex flex-col gap-2 rounded-lg border p-3',
        professeur
          ? 'bip-mint border-on-tint'
          : m.estMoi
            ? 'border-line bg-accent-soft'
            : 'border-line bg-surface-raised',
      ].join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex items-center gap-2">
          {professeur && (
            <Icon name="chalkboard-teacher" size={20} weight="bold" label="Professeur" />
          )}
          <span
            className={`font-prose text-sm font-extrabold ${professeur ? 'text-on-tint' : 'text-ink'}`}
          >
            {m.estMoi ? 'Toi' : m.auteurNom}
          </span>
        </div>
        <span className="flex items-center gap-2">
          <span className={`font-prose text-xs ${professeur ? 'text-on-tint' : 'text-ink-muted'}`}>
            {horodatage(m.createdAt)}
          </span>
          {!m.estMoi && <Signaler messageId={m.id} professeur={professeur} />}
        </span>
      </div>
      <p
        className={`whitespace-pre-line break-words font-prose text-sm ${professeur ? 'text-on-tint' : 'text-ink'}`}
      >
        {m.corps}
      </p>
    </article>
  )
}

function Composer({ salonId, onEnvoye }: { salonId: string; onEnvoye: () => Promise<void> }) {
  const [corps, setCorps] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const vide = corps.trim() === ''

  async function envoyer(e: React.FormEvent) {
    e.preventDefault()
    if (vide || envoi) return
    setEnvoi(true)
    setErreur(null)
    try {
      await publierDansSalon(apiBaseUrl(), salonId, corps)
      setCorps('')
      await onEnvoye()
    } catch (err) {
      setErreur(messageErreur(err, "Impossible d'envoyer ton message."))
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={envoyer} aria-label="Écrire un message" className="flex flex-col gap-2">
      <label htmlFor={`message-${salonId}`} className="sr-only">
        Ton message
      </label>
      <textarea
        id={`message-${salonId}`}
        value={corps}
        onChange={(e) => setCorps(e.target.value)}
        maxLength={MESSAGE_MAX}
        rows={2}
        placeholder="Écris un message à ta classe…"
        className="w-full resize-none rounded-md border border-line bg-surface-page px-3 py-2 font-prose text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />
      {erreur && (
        <p role="alert" className="font-prose text-sm text-danger">
          {erreur}
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <p className="font-prose text-xs text-ink-muted">
          Pas de lien ni d’information personnelle.
        </p>
        <Button type="submit" size="sm" loading={envoi} disabled={vide}>
          Envoyer
        </Button>
      </div>
    </form>
  )
}

function Signaler({ messageId, professeur }: { messageId: string; professeur?: boolean }) {
  const container = useContext(SalonDialog)
  const ouvertEnModal = useRef(false)
  const [ouvert, setOuvert] = useState(false)
  const [motif, setMotif] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [signale, setSignale] = useState(false)

  async function signaler(e: React.FormEvent) {
    e.preventDefault()
    if (envoi) return
    setEnvoi(true)
    setErreur(null)
    try {
      await signalerMessageSalon(apiBaseUrl(), messageId, motif)
      setSignale(true)
      setOuvert(false)
    } catch (err) {
      setErreur(messageErreur(err, 'Impossible de signaler ce message.'))
    } finally {
      setEnvoi(false)
    }
  }

  if (signale) {
    return <span className="font-prose text-xs text-ink-muted">Signalé</span>
  }

  return (
    <Dialog.Root
      open={ouvert}
      onOpenChange={(open) => {
        if (open) ouvertEnModal.current = container?.matches(':modal') ?? false
        setOuvert(open)
      }}
    >
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Signaler ce message"
          className={`${professeur ? 'text-on-tint' : 'text-ink-muted'} hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
        >
          <Icon name="flag" size={14} aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            // A delayed report-dialog close must not steal focus after the salon is reduced.
            if (ouvertEnModal.current && !container?.matches(':modal')) event.preventDefault()
          }}
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-line bg-surface-panel p-5 font-prose text-ink focus-visible:outline-none"
        >
          <Dialog.Title className="font-display text-lg font-extrabold text-ink">
            Signaler ce message
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-ink-muted">
            Ton professeur le verra et pourra le masquer. Dis-lui ce qui ne va pas (facultatif).
          </Dialog.Description>
          <form onSubmit={signaler} className="mt-4 flex flex-col gap-4">
            <TextInput
              label="Motif (facultatif)"
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              maxLength={500}
            />
            {erreur && (
              <p role="alert" className="text-sm text-danger">
                {erreur}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button variant="ghost" size="sm" type="button">
                  Annuler
                </Button>
              </Dialog.Close>
              <Button variant="destructive" size="sm" type="submit" loading={envoi}>
                Signaler
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
