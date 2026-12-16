import type { Metadata } from 'next'

import { CreerDevoir } from '@/components/prof/creer-devoir'

export const metadata: Metadata = {
  title: 'Nouveau devoir — Brio',
}

// `?exercice=<id>`: the library's « Donner » opens the form with that exercise chosen.
export default async function NouveauDevoirPage({
  searchParams,
}: {
  searchParams: Promise<{ exercice?: string | string[] }>
}) {
  const { exercice } = await searchParams
  return <CreerDevoir exerciceInitial={typeof exercice === 'string' ? exercice : undefined} />
}
