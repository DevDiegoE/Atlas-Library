import { useEffect, useMemo, useState } from 'react'
import { useLibraryState } from '@/application/context/use-library-context'
import {
  applyLibraryStateToBook,
  applyLibraryStateToBooks,
} from '@/application/selectors/library-book-state'
import type { Book } from '@/domain/models/library'
import {
  getOpenLibraryBookDetails,
  getRelatedBooks,
} from '@/infrastructure/api/open-library-api'
import { sanitizeBookId } from '@/infrastructure/security/input-sanitizers'

interface UseBookDetailsResult {
  book: Book | null
  relatedBooks: Book[]
  isLoading: boolean
  error: string
}

export function useBookDetails(bookId?: string): UseBookDetailsResult {
  const sanitizedBookId = sanitizeBookId(bookId)
  const [rawBook, setRawBook] = useState<Book | null>(null)
  const [rawRelatedBooks, setRawRelatedBooks] = useState<Book[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const libraryState = useLibraryState()
  const book = useMemo(
    () => (rawBook ? applyLibraryStateToBook(rawBook, libraryState) : null),
    [libraryState, rawBook]
  )
  const relatedBooks = useMemo(
    () => applyLibraryStateToBooks(rawRelatedBooks, libraryState),
    [libraryState, rawRelatedBooks]
  )

  useEffect(() => {
    if (!bookId || !sanitizedBookId) {
      return
    }

    const currentBookId: string = sanitizedBookId
    const controller = new AbortController()

    async function loadDetails() {
      setIsLoading(true)
      setError('')

      try {
        const nextBook = await getOpenLibraryBookDetails(
          currentBookId,
          controller.signal
        )

        if (!nextBook) {
          setError('We could not find that title.')
          setRawBook(null)
          setRawRelatedBooks([])
          return
        }

        setRawBook(nextBook)

        const nextRelatedBooks = await getRelatedBooks(
          nextBook.subjects,
          nextBook.id,
          controller.signal
        )
        setRawRelatedBooks(nextRelatedBooks)
      } catch (requestError) {
        if (controller.signal.aborted) {
          return
        }

        const message =
          requestError instanceof Error
            ? requestError.message
            : 'Unable to load book details.'

        setError(message)
        setRawBook(null)
        setRawRelatedBooks([])
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadDetails()

    return () => {
      controller.abort()
    }
  }, [bookId, sanitizedBookId])

  if (!bookId) {
    return {
      book: null,
      relatedBooks: [],
      isLoading: false,
      error: '',
    }
  }

  if (!sanitizedBookId) {
    return {
      book: null,
      relatedBooks: [],
      isLoading: false,
      error: 'That book identifier is not valid.',
    }
  }

  return { book, relatedBooks, isLoading, error }
}
