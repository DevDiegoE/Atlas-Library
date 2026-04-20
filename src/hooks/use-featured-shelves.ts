import { useEffect, useState } from 'react'
import type { Book, FeaturedShelf } from '@/domain/models/library'
import { featuredShelves } from '@/infrastructure/catalog/catalog-config'
import { getFeaturedShelves } from '@/infrastructure/api/open-library-api'

export interface FeaturedShelfResult extends FeaturedShelf {
  books: Book[]
}

interface UseFeaturedShelvesResult {
  shelves: FeaturedShelfResult[]
  isLoading: boolean
  error: string
}

export function useFeaturedShelves(): UseFeaturedShelvesResult {
  const [shelves, setShelves] = useState<FeaturedShelfResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadShelves() {
      setIsLoading(true)
      setError('')

      try {
        const nextShelves = await getFeaturedShelves(featuredShelves, controller.signal)
        setShelves(nextShelves)
      } catch (requestError) {
        if (controller.signal.aborted) {
          return
        }

        const message =
          requestError instanceof Error
            ? requestError.message
            : 'Unable to load featured shelves.'

        setError(message)
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadShelves()

    return () => {
      controller.abort()
    }
  }, [])

  return { shelves, isLoading, error }
}
