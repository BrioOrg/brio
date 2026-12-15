import { Skeleton } from '@/components/ui/skeleton'

export default function LoadingExercises() {
  return (
    <main
      className="bip-width grid gap-5 py-8"
      aria-label="Chargement des exercices"
      aria-busy="true"
    >
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-48 w-full" />
    </main>
  )
}
