'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function ExercisesError({ reset }: { reset: () => void }) {
  return (
    <main className="bip-width grid gap-4 py-8">
      <h1 className="bip-title">Exercices indisponibles</h1>
      <p role="alert">Impossible de charger les exercices pour le moment.</p>
      <div className="flex flex-wrap gap-4">
        <Button onClick={reset}>Réessayer</Button>
        <Link href="/explorer/exercices" className="min-h-11 py-2 font-semibold underline">
          Choisir une matière
        </Link>
      </div>
    </main>
  )
}
