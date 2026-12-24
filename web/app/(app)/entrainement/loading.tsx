import { PageMain } from '@/components/ui/page'
import { Skeleton } from '@/components/ui/skeleton'

export default function EntrainementLoading() {
  return (
    <PageMain>
      <p role="status" className="sr-only">
        Chargement des exercices…
      </p>
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </PageMain>
  )
}
