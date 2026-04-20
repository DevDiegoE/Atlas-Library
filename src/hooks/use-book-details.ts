import { useEffect, useState } from 'react'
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
  const [book, setBook] = useState<Book | null>(null)
  const [relatedBooks, setRelatedBooks] = useState<Book[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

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
          setBook(null)
          setRelatedBooks([])
          return
        }

        setBook(nextBook)

        const nextRelatedBooks = await getRelatedBooks(
          nextBook.subjects,
          nextBook.id,
          controller.signal
        )
        setRelatedBooks(nextRelatedBooks)
      } catch (requestError) {
        if (controller.signal.aborted) {
          return
        }

        const message =
          requestError instanceof Error
            ? requestError.message
            : 'Unable to load book details.'

        setError(message)
        setBook(null)
        setRelatedBooks([])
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
