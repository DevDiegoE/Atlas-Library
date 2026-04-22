import { useEffect, useMemo, useState } from 'react'
import { useLibraryState } from '@/application/context/use-library-context'
import { applyLibraryStateToBooks } from '@/application/selectors/library-book-state'
import type { Book, CatalogSortOption } from '@/domain/models/library'
import {
  searchOpenLibraryBooks,
  sortBooks,
} from '@/infrastructure/api/open-library-api'

interface UseBooksOptions {
  query: string
  subject?: string
  page?: number
  sortBy?: CatalogSortOption
  enabled?: boolean
}

interface UseBooksResult {
  books: Book[]
  totalBooks: number
  page: number
  pageSize: number
  hasPreviousPage: boolean
  hasNextPage: boolean
  isTotalExact: boolean
  isLoading: boolean
  error: string
}

export function useBooks({
  query,
  subject,
  page = 1,
  sortBy = 'relevance',
  enabled = true,
}: UseBooksOptions): UseBooksResult {
  const [rawBooks, setRawBooks] = useState<Book[]>([])
  const [totalBooks, setTotalBooks] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [pageSize, setPageSize] = useState(24)
  const [hasPreviousPage, setHasPreviousPage] = useState(false)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [isTotalExact, setIsTotalExact] = useState(true)
  const libraryState = useLibraryState()

  const books = useMemo(
    () => applyLibraryStateToBooks(rawBooks, libraryState),
    [libraryState, rawBooks]
  )

  useEffect(() => {
    if (!enabled) {
      return undefined
    }

    const controller = new AbortController()

    async function loadBooks() {
      setIsLoading(true)
      setError('')

      try {
        const results = await searchOpenLibraryBooks({
          query,
          subject,
          page,
          signal: controller.signal,
        })
        setRawBooks(sortBooks(results.books, sortBy))
        setTotalBooks(results.totalBooks)
        setPageSize(results.pageSize)
        setHasPreviousPage(results.hasPreviousPage)
        setHasNextPage(results.hasNextPage)
        setIsTotalExact(results.isTotalExact)
      } catch (requestError) {
        if (controller.signal.aborted) {
          return
        }

        const message =
          requestError instanceof Error
            ? requestError.message
            : 'Unable to fetch books.'

        setError(message)
        setRawBooks([])
        setTotalBooks(0)
        setHasPreviousPage(false)
        setHasNextPage(false)
        setIsTotalExact(true)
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
  }, [enabled, page, query, subject, sortBy])

  return {
    books: enabled ? books : [],
    totalBooks: enabled ? totalBooks : 0,
    page,
    pageSize,
    hasPreviousPage: enabled ? hasPreviousPage : false,
    hasNextPage: enabled ? hasNextPage : false,
    isTotalExact: enabled ? isTotalExact : true,
    isLoading: enabled ? isLoading : false,
    error: enabled ? error : '',
  }
}
