import type { Book, BookSearchResult, FeaturedShelf } from '@/domain/models/library'
import {
  clearExpiredResponses,
  getCachedResponse,
  setCachedResponse,
} from '@/infrastructure/api/request-cache'
import { catalogSubjects } from '@/infrastructure/catalog/catalog-config'
import { mapGoogleVolumeToBook } from '@/infrastructure/mappers/book-mappers'
import { sanitizeSearchQuery, sanitizeSubjectValue } from '@/infrastructure/security/input-sanitizers'

interface GoogleBooksVolume {
  id: string
  volumeInfo?: {
    title?: string
    subtitle?: string
    authors?: string[]
    description?: string
    publishedDate?: string
    categories?: string[]
    language?: string
    publisher?: string
    pageCount?: number
    industryIdentifiers?: Array<{
      type?: string
      identifier?: string
    }>
    imageLinks?: {
      smallThumbnail?: string
      thumbnail?: string
      small?: string
      medium?: string
      large?: string
      extraLarge?: string
    }
    averageRating?: number
    ratingsCount?: number
    previewLink?: string
    infoLink?: string
    canonicalVolumeLink?: string
  }
}

interface GoogleBooksVolumesResponse {
  totalItems?: number
  items?: GoogleBooksVolume[]
}

const GOOGLE_BOOKS_BASE_URL = 'https://www.googleapis.com/books/v1'
const GOOGLE_BOOK_PREFIX = 'gb_'
const DEFAULT_LIMIT = 24
const MIXED_SUBJECT_BATCH_SIZE = 6
const mixedCatalogSubjects = catalogSubjects
  .filter((subject) => subject.value !== 'all')
  .map((subject) => subject.value)

function normalizePage(page?: number) {
  if (!page || Number.isNaN(page)) {
    return 1
  }

  return Math.max(1, Math.floor(page))
}

function normalizeGoogleSubject(subject?: string) {
  const normalizedSubject = sanitizeSubjectValue(subject)
  return normalizedSubject === 'all' ? 'all' : normalizedSubject.replaceAll('_', ' ')
}

function buildGoogleBooksQuery(query?: string, subject?: string) {
  const terms: string[] = []
  const normalizedQuery = sanitizeSearchQuery(query ?? '')
  const normalizedSubject = normalizeGoogleSubject(subject)

  if (normalizedQuery) {
    terms.push(normalizedQuery)
  }

  if (normalizedSubject !== 'all') {
    terms.push(`subject:${normalizedSubject}`)
  }

  if (terms.length === 0) {
    terms.push('subject:fiction')
  }

  return terms.join(' ')
}

function buildSearchResult(
  books: Book[],
  totalBooks: number,
  page: number,
  pageSize: number
): BookSearchResult {
  return {
    books,
    totalBooks: Math.max(totalBooks, books.length),
    page,
    pageSize,
    hasPreviousPage: page > 1,
    hasNextPage: page * pageSize < totalBooks,
    isTotalExact: true,
  }
}

function dedupeBooks(books: Book[]) {
  return Array.from(new Map(books.map((book) => [book.id, book])).values())
}

async function requestGoogleBooks<T>(url: string, signal?: AbortSignal): Promise<T> {
  const cacheKey = `google-books:${url}`
  clearExpiredResponses()

  const cachedResponse = getCachedResponse<T>(cacheKey)

  if (cachedResponse) {
    return cachedResponse
  }

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Google Books request failed with status ${response.status}.`)
  }

  const payload = (await response.json()) as T
  setCachedResponse(cacheKey, payload)
  return payload
}

async function searchGoogleBooksVolumes(
  query: string,
  page: number,
  limit: number,
  signal?: AbortSignal
) {
  const startIndex = (page - 1) * limit
  const payload = await requestGoogleBooks<GoogleBooksVolumesResponse>(
    `${GOOGLE_BOOKS_BASE_URL}/volumes?q=${encodeURIComponent(query)}&startIndex=${startIndex}&maxResults=${limit}&printType=books`,
    signal
  )

  return {
    books: dedupeBooks((payload.items ?? []).map(mapGoogleVolumeToBook)),
    totalBooks: payload.totalItems ?? 0,
  }
}

async function getMixedGoogleCatalogPage(
  page: number,
  limit: number,
  signal?: AbortSignal
): Promise<BookSearchResult> {
  const startIndex = (page - 1) * MIXED_SUBJECT_BATCH_SIZE
  const subjectPayloads = await Promise.all(
    mixedCatalogSubjects.map((subject) =>
      requestGoogleBooks<GoogleBooksVolumesResponse>(
        `${GOOGLE_BOOKS_BASE_URL}/volumes?q=${encodeURIComponent(`subject:${subject.replaceAll('_', ' ')}`)}&startIndex=${startIndex}&maxResults=${MIXED_SUBJECT_BATCH_SIZE}&printType=books`,
        signal
      )
    )
  )

  const subjectGroups = subjectPayloads.map((payload) =>
    (payload.items ?? []).map(mapGoogleVolumeToBook)
  )
  const staggeredBooks: Book[] = []
  let currentIndex = 0

  while (staggeredBooks.length < limit) {
    let foundBook = false

    for (const group of subjectGroups) {
      const currentBook = group[currentIndex]

      if (currentBook) {
        staggeredBooks.push(currentBook)
        foundBook = true

        if (staggeredBooks.length === limit) {
          break
        }
      }
    }

    if (!foundBook) {
      break
    }

    currentIndex += 1
  }

  const books = dedupeBooks(staggeredBooks).slice(0, limit)
  const totalBooks = subjectPayloads.reduce(
    (sum, payload) => sum + (payload.totalItems ?? payload.items?.length ?? 0),
    0
  )

  return buildSearchResult(books, totalBooks, page, limit)
}

export function isGoogleBookId(bookId: string) {
  return bookId.startsWith(GOOGLE_BOOK_PREFIX)
}

function stripGoogleBookId(bookId: string) {
  return bookId.slice(GOOGLE_BOOK_PREFIX.length)
}

export async function searchGoogleBooks({
  query,
  subject,
  page = 1,
  limit = DEFAULT_LIMIT,
  signal,
}: {
  query: string
  subject?: string
  page?: number
  limit?: number
  signal?: AbortSignal
}): Promise<BookSearchResult> {
  const normalizedPage = normalizePage(page)
  const normalizedQuery = sanitizeSearchQuery(query)
  const normalizedSubject = sanitizeSubjectValue(subject)

  if (!normalizedQuery && normalizedSubject === 'all') {
    return getMixedGoogleCatalogPage(normalizedPage, limit, signal)
  }

  const googleQuery = buildGoogleBooksQuery(normalizedQuery, normalizedSubject)
  const result = await searchGoogleBooksVolumes(googleQuery, normalizedPage, limit, signal)

  return buildSearchResult(result.books, result.totalBooks, normalizedPage, limit)
}

export async function getGoogleBookDetails(
  bookId: string,
  signal?: AbortSignal
): Promise<Book | null> {
  const volumeId = isGoogleBookId(bookId) ? stripGoogleBookId(bookId) : bookId

  const payload = await requestGoogleBooks<GoogleBooksVolume>(
    `${GOOGLE_BOOKS_BASE_URL}/volumes/${encodeURIComponent(volumeId)}`,
    signal
  )

  if (!payload.id) {
    return null
  }

  return mapGoogleVolumeToBook(payload)
}

export async function getGoogleRelatedBooks(
  subjects: string[],
  excludedBookId: string,
  signal?: AbortSignal
): Promise<Book[]> {
  const firstSubject = subjects[0]

  if (!firstSubject) {
    return []
  }

  const related = await searchGoogleBooks({
    query: '',
    subject: firstSubject,
    limit: 8,
    page: 1,
    signal,
  })

  return related.books.filter((book) => book.id !== excludedBookId).slice(0, 4)
}

export async function getGoogleFeaturedShelves(
  shelves: FeaturedShelf[],
  signal?: AbortSignal
): Promise<Array<FeaturedShelf & { books: Book[] }>> {
  const results = await Promise.all(
    shelves.map(async (shelf) => {
      const searchResult = await searchGoogleBooks({
        query: '',
        subject: shelf.subject,
        limit: 4,
        page: 1,
        signal,
      })

      return {
        ...shelf,
        books: searchResult.books,
      }
    })
  )

  return results
}
