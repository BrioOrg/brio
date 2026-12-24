'use client'

import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { PageMain } from '@/components/ui/page'
import { ENTRAINEMENT } from '@/lib/entrainement'

export default function EntrainementError({ reset }: { reset: () => void }) {
  return (
    <PageMain>
      <h1 className="bip-title">Exercices indisponibles</h1>
      <p role="alert">Impossible de charger les exercices pour le moment.</p>
      <div className="flex flex-wrap gap-4">
        <Button onClick={reset}>Réessayer</Button>
        <Link href={ENTRAINEMENT} className="min-h-11 py-2 font-semibold underline">
          Choisir une matière
        </Link>
      </div>
    </PageMain>
  )
}
