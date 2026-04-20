import { useEffect, useState } from 'react'
import type { Book, CatalogSortOption } from '@/domain/models/library'
import {
  searchOpenLibraryBooks,
  sortBooks,
} from '@/infrastructure/api/open-library-api'

interface UseBooksOptions {
  query: string
  subject?: string
  sortBy?: CatalogSortOption
}

interface UseBooksResult {
  books: Book[]
  isLoading: boolean
  error: string
}

export function useBooks({
  query,
  subject,
  sortBy = 'relevance',
}: UseBooksOptions): UseBooksResult {
  const [books, setBooks] = useState<Book[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadBooks() {
      setIsLoading(true)
      setError('')

      try {
        const results = await searchOpenLibraryBooks({
          query,
          subject,
          signal: controller.signal,
        })
        setBooks(sortBooks(results, sortBy))
      } catch (requestError) {
        if (controller.signal.aborted) {
          return
        }

        const message =
          requestError instanceof Error
            ? requestError.message
            : 'Unable to fetch books.'

        setError(message)
        setBooks([])
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadBooks()

    return () => {
      controller.abort()
    }
  }, [query, subject, sortBy])

  return { books, isLoading, error }
}
