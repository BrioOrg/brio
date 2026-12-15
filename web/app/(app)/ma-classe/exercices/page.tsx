import { cookies } from 'next/headers'
import type { Metadata } from 'next'

import { ClassExerciseLibrary } from '@/components/exercices-rediges/class-exercise-library'
import { getCatalogue, getCoursVisibles } from '@/lib/api'

export const metadata: Metadata = { title: 'Exercices de ta classe — Brio' }
export const dynamic = 'force-dynamic'

export default async function ClassExercisesPage({
  searchParams,
}: {
  searchParams: Promise<{ matiere?: string | string[]; classe?: string | string[] }>
}) {
  const cookie = (await cookies()).toString()
  const [catalogue, cours, query] = await Promise.all([
    getCatalogue(),
    getCoursVisibles(cookie),
    searchParams,
  ])
  return (
    <ClassExerciseLibrary
      catalogue={catalogue}
      cours={cours}
      initialSubject={typeof query.matiere === 'string' ? query.matiere : undefined}
      initialClass={typeof query.classe === 'string' ? query.classe : undefined}
    />
  )
}
