'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function ClassExercisesError({ reset }: { reset: () => void }) {
  return (
    <section className="grid gap-4">
      <h2 className="bip-title">Exercices indisponibles</h2>
      <p role="alert">Impossible de charger les cours et leurs exercices pour le moment.</p>
      <div className="flex flex-wrap gap-4">
        <Button onClick={reset}>Réessayer</Button>
        <Link href="/ma-classe/cours" className="min-h-11 py-2 font-semibold underline">
          Voir mes cours
        </Link>
      </div>
    </section>
  )
}
