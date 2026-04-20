import { Compass } from 'lucide-react'
import { EmptyState } from '@/presentation/components/empty-state'

export function NotFoundPage() {
  return (
    <div className="page">
      <EmptyState
        icon={<Compass size={28} aria-hidden="true" />}
        title="That shelf does not exist."
        description="The route is missing, but the rest of the library is ready for browsing."
        actionLabel="Go back home"
        actionTo="/"
      />
    </div>
  )
}
