'use client'

import { useState } from 'react'
import { apiBaseUrl } from '@/lib/api-base-url'

export function ConfirmButton({ token }: { token: string }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleConfirm() {
    setPending(true)
    setError(null)
    try {
      const res = await fetch(
        `${apiBaseUrl()}/api/consentements/${encodeURIComponent(token)}/validation`,
        { method: 'POST', credentials: 'include' }
      )
      if (res.ok) {
        window.location.href = '/consentement/succes'
      } else if (res.status === 400) {
        setError(
          "Ce lien est invalide ou a déjà été utilisé. Demandez un nouveau lien à l'établissement."
        )
      } else {
        setError("Une erreur inattendue s'est produite. Réessayez dans un instant.")
      }
    } catch {
      setError('Impossible de joindre le serveur. Vérifiez votre connexion.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="rounded-md border-2 border-danger px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <button
        onClick={handleConfirm}
        disabled={pending}
        className="bip-action bip-primary w-full disabled:opacity-60"
      >
        {pending ? 'Confirmation en cours…' : 'Je confirme mon consentement'}
      </button>
    </div>
  )
}
