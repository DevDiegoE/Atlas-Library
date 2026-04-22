import { useEffect, useMemo, useState } from 'react'
import { useLibraryState } from '@/application/context/use-library-context'
import { applyLibraryStateToBooks } from '@/application/selectors/library-book-state'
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
  const [rawShelves, setRawShelves] = useState<FeaturedShelfResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const libraryState = useLibraryState()

  const shelves = useMemo(
    () =>
      rawShelves.map((shelf) => ({
        ...shelf,
        books: applyLibraryStateToBooks(shelf.books, libraryState),
      })),
    [libraryState, rawShelves]
  )

  useEffect(() => {
    const controller = new AbortController()

    async function loadShelves() {
      setIsLoading(true)
      setError('')

      try {
        const nextShelves = await getFeaturedShelves(featuredShelves, controller.signal)
        setRawShelves(nextShelves)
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
