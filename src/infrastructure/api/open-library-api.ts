import type {
  Book,
  BookSearchResult,
  CatalogSortOption,
  FeaturedShelf,
} from '@/domain/models/library'
import {
  getGoogleBookDetails,
  getGoogleFeaturedShelves,
  getGoogleRelatedBooks,
  isGoogleBookId,
  searchGoogleBooks,
} from '@/infrastructure/api/google-books-api'
import {
  clearExpiredResponses,
  getCachedResponse,
  setCachedResponse,
} from '@/infrastructure/api/request-cache'
import { catalogSubjects } from '@/infrastructure/catalog/catalog-config'
import {
  buildInventorySeed,
  buildSyntheticRating,
  mapOpenLibraryDocToBook,
} from '@/infrastructure/mappers/book-mappers'
import {
  sanitizeBookId,
  sanitizeSearchQuery,
  sanitizeSubjectValue,
} from '@/infrastructure/security/input-sanitizers'

interface SearchBooksParams {
  query: string
  subject?: string
  page?: number
  limit?: number
  signal?: AbortSignal
}

interface OpenLibrarySearchResponse {
  numFound?: number
  num_found?: number
  docs: Array<{
    key: string
    title?: string
    subtitle?: string
    author_name?: string[]
    first_publish_year?: number
    subject?: string[]
    cover_i?: number
    edition_count?: number
    ratings_average?: number
    ratings_count?: number
    publisher?: string[]
    language?: string[]
    isbn?: string[]
  }>
}

interface OpenLibraryWorkResponse {
  key: string
  title?: string
  subtitle?: string
  description?: string | { value?: string }
  subjects?: string[]
  covers?: number[]
  authors?: Array<{ author?: { key: string } }>
  first_publish_date?: string
}

interface OpenLibraryEditionResponse {
  entries?: Array<{
    isbn_13?: string[]
    isbn_10?: string[]
    number_of_pages?: number
    publishers?: Array<{ name?: string }>
    languages?: Array<{ key?: string }>
    publish_date?: string
  }>
}

interface OpenLibraryAuthorResponse {
  name?: string
}

const OPEN_LIBRARY_BASE_URL = 'https://openlibrary.org'
const DEFAULT_LIMIT = 24
const MIXED_SUBJECT_BATCH_SIZE = 6
const SEARCH_FIELDS = [
  'key',
  'title',
  'subtitle',
  'author_name',
  'first_publish_year',
  'subject',
  'cover_i',
  'edition_count',
  'ratings_average',
  'ratings_count',
  'publisher',
  'language',
  'isbn',
].join(',')
const mixedCatalogSubjects = catalogSubjects
  .filter((subject) => subject.value !== 'all')
  .map((subject) => subject.value)

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === 'AbortError'
}

function shouldUseGoogleBooksFallback(error: unknown) {
  if (isAbortError(error)) {
    return false
  }

  if (!(error instanceof Error)) {
    return true
  }

  if (error.message.includes('Search terms must contain at least 3 meaningful characters.')) {
    return false
  }

  return true
}

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const cacheKey = `open-library:${url}`
  clearExpiredResponses()

  const cachedResponse = getCachedResponse<T>(cacheKey)

  if (cachedResponse) {
    return cachedResponse
  }

  let lastError: Error | null = null

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
        },
        signal,
      })

      if (!response.ok) {
        if (response.status === 422) {
          throw new Error('Search terms must contain at least 3 meaningful characters.')
        }

        if (response.status >= 500 && attempt === 0) {
          await new Promise((resolve) => {
            setTimeout(resolve, 250)
          })
          continue
        }

        throw new Error(`Open Library request failed with status ${response.status}.`)
      }

      const payload = (await response.json()) as T
      setCachedResponse(cacheKey, payload)
      return payload
    } catch (error) {
      if (isAbortError(error)) {
        throw error
      }

      lastError = error instanceof Error ? error : new Error('Unable to reach Open Library.')

      if (attempt === 0) {
        await new Promise((resolve) => {
          setTimeout(resolve, 250)
        })
        continue
      }
    }
  }

  throw lastError ?? new Error('Unable to reach Open Library.')
}

function normalizeSubjectLabel(subject: string) {
  return subject.replaceAll('_', ' ').toLowerCase()
}

function matchesSubject(book: Book, subject?: string) {
  const normalizedSubject = sanitizeSubjectValue(subject)

  if (!normalizedSubject || normalizedSubject === 'all') {
    return true
  }

  const normalizedFilter = normalizeSubjectLabel(normalizedSubject)
  return book.subjects.some((bookSubject) =>
    bookSubject.toLowerCase().includes(normalizedFilter)
  )
}

function mapDescription(description: OpenLibraryWorkResponse['description']) {
  if (!description) {
    return 'No editorial summary is available for this title yet.'
  }

  if (typeof description === 'string') {
    return description
  }

  return description.value ?? 'No editorial summary is available for this title yet.'
}

function buildCoverUrl(coverId?: number) {
  if (!coverId) {
    return 'https://placehold.co/640x960/F4EDE3/20423A?text=Atlas+Library'
  }

  return `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
}

function normalizePage(page?: number) {
  if (!page || Number.isNaN(page)) {
    return 1
  }

  return Math.max(1, Math.floor(page))
}

function buildSearchResult(
  books: Book[],
  totalBooks: number,
  page: number,
  pageSize: number,
  isTotalExact = true
): BookSearchResult {
  return {
    books,
    totalBooks: Math.max(totalBooks, books.length),
    page,
    pageSize,
    hasPreviousPage: page > 1,
    hasNextPage: page * pageSize < totalBooks,
    isTotalExact,
  }
}

function dedupeBooks(books: Book[]) {
  return Array.from(new Map(books.map((book) => [book.id, book])).values())
}

function getSearchResponseTotal(payload: OpenLibrarySearchResponse) {
  return payload.numFound ?? payload.num_found ?? payload.docs.length
}

function buildSearchUrl(
  params: Record<string, string | number | undefined | null>
) {
  const url = new URL(`${OPEN_LIBRARY_BASE_URL}/search.json`)

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    url.searchParams.set(key, String(value))
  })

  return url.toString()
}

async function getBooksBySubjectPage(
  subject: string,
  options?: { limit?: number; page?: number; signal?: AbortSignal }
): Promise<BookSearchResult> {
  const page = normalizePage(options?.page)
  const limit = options?.limit ?? DEFAULT_LIMIT
  const payload = await requestJson<OpenLibrarySearchResponse>(
    buildSearchUrl({
      q: buildSubjectOnlySearchQuery(subject),
      page,
      limit,
      fields: SEARCH_FIELDS,
    }),
    options?.signal
  )

  const books = dedupeBooks(payload.docs.map(mapOpenLibraryDocToBook))
  return buildSearchResult(books, getSearchResponseTotal(payload), page, limit)
}

async function getMixedCatalogPage(
  page: number,
  limit: number,
  signal?: AbortSignal
): Promise<BookSearchResult> {
  const subjectPayloads = await Promise.all(
    mixedCatalogSubjects.map((subject) =>
      requestJson<OpenLibrarySearchResponse>(
        buildSearchUrl({
          q: buildSubjectOnlySearchQuery(subject),
          page,
          limit: MIXED_SUBJECT_BATCH_SIZE,
          fields: SEARCH_FIELDS,
        }),
        signal
      )
    )
  )

  const subjectGroups = subjectPayloads.map((payload) =>
    payload.docs.map(mapOpenLibraryDocToBook)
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
    (sum, payload) => sum + getSearchResponseTotal(payload),
    0
  )

  return buildSearchResult(books, totalBooks, page, limit)
}

function buildOpenLibrarySearchQuery(query: string, subject?: string) {
  const normalizedQuery = sanitizeSearchQuery(query)
  const normalizedSubject = sanitizeSubjectValue(subject)

  if (normalizedSubject === 'all') {
    return normalizedQuery
  }

  return `(${normalizedQuery}) AND subject_key:${normalizedSubject}`
}

function buildSubjectOnlySearchQuery(subject: string) {
  return `subject_key:${sanitizeSubjectValue(subject)}`
}

async function searchBooksByQueryPage(
  query: string,
  subject: string | undefined,
  page: number,
  limit: number,
  signal?: AbortSignal
): Promise<{
  books: Book[]
  totalBooks: number
  canLoadMore: boolean
}> {
  const payload = await requestJson<OpenLibrarySearchResponse>(
    buildSearchUrl({
      q: buildOpenLibrarySearchQuery(query, subject),
      page,
      limit,
      fields: SEARCH_FIELDS,
    }),
    signal
  )

  const books = dedupeBooks(payload.docs.map(mapOpenLibraryDocToBook))
  const totalBooks = getSearchResponseTotal(payload)

  return {
    books,
    totalBooks,
    canLoadMore: page * limit < totalBooks,
  }
}

function mapLanguageKey(languageKey?: string) {
  if (!languageKey) {
    return 'Unknown'
  }

  return languageKey.replace('/languages/', '').toUpperCase()
}

export function sortBooks(books: Book[], sortBy: CatalogSortOption) {
  const sortedBooks = [...books]

  switch (sortBy) {
    case 'title':
      return sortedBooks.sort((left, right) => left.title.localeCompare(right.title))
    case 'author':
      return sortedBooks.sort((left, right) => left.author.localeCompare(right.author))
    case 'year':
      return sortedBooks.sort(
        (left, right) => (right.publishedYear ?? 0) - (left.publishedYear ?? 0)
      )
    case 'popularity':
      return sortedBooks.sort(
        (left, right) => (right.ratingsCount ?? 0) - (left.ratingsCount ?? 0)
      )
    case 'rating':
      return sortedBooks.sort(
        (left, right) => (right.ratingsAverage ?? 0) - (left.ratingsAverage ?? 0)
      )
    default:
      return sortedBooks
  }
}

export async function getBooksBySubject(
  subject: string,
  options?: { limit?: number; signal?: AbortSignal }
): Promise<Book[]> {
  try {
    const result = await getBooksBySubjectPage(subject, {
      limit: options?.limit ?? DEFAULT_LIMIT,
      page: 1,
      signal: options?.signal,
    })

    return result.books
  } catch (error) {
    if (!shouldUseGoogleBooksFallback(error)) {
      throw error
    }

    const result = await searchGoogleBooks({
      query: '',
      subject,
      limit: options?.limit ?? DEFAULT_LIMIT,
      page: 1,
      signal: options?.signal,
    })

    return result.books
  }
}

export async function searchOpenLibraryBooks({
  query,
  subject,
  page = 1,
  limit = DEFAULT_LIMIT,
  signal,
}: SearchBooksParams): Promise<BookSearchResult> {
  try {
    const normalizedQuery = sanitizeSearchQuery(query)
    const normalizedSubject = sanitizeSubjectValue(subject)
    const normalizedPage = normalizePage(page)

    if (!normalizedQuery) {
      if (normalizedSubject === 'all') {
        return getMixedCatalogPage(normalizedPage, limit, signal)
      }

      return getBooksBySubjectPage(normalizedSubject, {
        limit,
        page: normalizedPage,
        signal,
      })
    }

    const searchResult = await searchBooksByQueryPage(
      normalizedQuery,
      normalizedSubject,
      normalizedPage,
      limit,
      signal
    )

    const books = searchResult.books.filter((book) =>
      matchesSubject(book, normalizedSubject)
    )

    return buildSearchResult(books, searchResult.totalBooks, normalizedPage, limit)
  } catch (error) {
    if (!shouldUseGoogleBooksFallback(error)) {
      throw error
    }

    return searchGoogleBooks({
      query,
      subject,
      page,
      limit,
      signal,
    })
  }
}

export async function getOpenLibraryBookDetails(
  bookId: string,
  signal?: AbortSignal
): Promise<Book | null> {
  if (isGoogleBookId(bookId)) {
    return getGoogleBookDetails(bookId, signal)
  }

  const sanitizedBookId = sanitizeBookId(bookId)

  if (!sanitizedBookId) {
    return null
  }

  try {
    const workKey = `/works/${sanitizedBookId}`

    const [workPayload, editionsPayload] = await Promise.all([
      requestJson<OpenLibraryWorkResponse>(
        `${OPEN_LIBRARY_BASE_URL}${workKey}.json`,
        signal
      ),
      requestJson<OpenLibraryEditionResponse>(
        `${OPEN_LIBRARY_BASE_URL}${workKey}/editions.json?limit=1`,
        signal
      ),
    ])

    const authorNames = await Promise.all(
      (workPayload.authors ?? []).slice(0, 3).map(async (authorReference) => {
        if (!authorReference.author?.key) {
          return 'Unknown author'
        }

        const authorPayload = await requestJson<OpenLibraryAuthorResponse>(
          `${OPEN_LIBRARY_BASE_URL}${authorReference.author.key}.json`,
          signal
        )

        return authorPayload.name ?? 'Unknown author'
      })
    )

    const firstEdition = editionsPayload.entries?.[0]
    const inventory = buildInventorySeed(workKey)
    const ratings = buildSyntheticRating(workKey)

    return {
      id: sanitizedBookId,
      workKey,
      title: workPayload.title ?? 'Untitled',
      subtitle: workPayload.subtitle,
      author: authorNames[0] ?? 'Unknown author',
      authors: authorNames.length > 0 ? authorNames : ['Unknown author'],
      coverUrl: buildCoverUrl(workPayload.covers?.[0]),
      description: mapDescription(workPayload.description),
      publishedYear: workPayload.first_publish_date
        ? Number.parseInt(workPayload.first_publish_date, 10) || undefined
        : undefined,
      firstPublishDate: workPayload.first_publish_date,
      pageCount: firstEdition?.number_of_pages,
      editionCount: editionsPayload.entries?.length,
      subjects: workPayload.subjects?.slice(0, 8) ?? [],
      languages:
        firstEdition?.languages?.map((language) => mapLanguageKey(language.key)) ?? [],
      publishers:
        firstEdition?.publishers?.map((publisher) => publisher.name ?? 'Unknown') ?? [],
      isbn: firstEdition?.isbn_13?.[0] ?? firstEdition?.isbn_10?.[0],
      sourceUrl: `https://openlibrary.org${workKey}`,
      ...ratings,
      ...inventory,
    }
  } catch (error) {
    if (!shouldUseGoogleBooksFallback(error)) {
      throw error
    }

    return getGoogleBookDetails(bookId, signal)
  }
}

export async function getRelatedBooks(
  subjects: string[],
  excludedBookId: string,
  signal?: AbortSignal
): Promise<Book[]> {
  try {
    const firstSubject = subjects[0]

    if (!firstSubject) {
      return []
    }

    const books = await getBooksBySubject(firstSubject, { limit: 8, signal })
    return books.filter((book) => book.id !== excludedBookId).slice(0, 4)
  } catch (error) {
    if (!shouldUseGoogleBooksFallback(error)) {
      throw error
    }

    return getGoogleRelatedBooks(subjects, excludedBookId, signal)
  }
}

export async function getFeaturedShelves(
  shelves: FeaturedShelf[],
  signal?: AbortSignal
): Promise<Array<FeaturedShelf & { books: Book[] }>> {
  try {
    const results = await Promise.all(
      shelves.map(async (shelf) => ({
        ...shelf,
        books: await getBooksBySubject(shelf.subject, { limit: 4, signal }),
      }))
    )

    return results
  } catch (error) {
    if (!shouldUseGoogleBooksFallback(error)) {
      throw error
    }

    return getGoogleFeaturedShelves(shelves, signal)
  }
}
