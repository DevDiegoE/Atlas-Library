import type { Book, CatalogSortOption, FeaturedShelf } from '@/domain/models/library'
import {
  buildInventorySeed,
  buildSyntheticRating,
  mapOpenLibraryDocToBook,
  mapSubjectWorkToBook,
} from '@/infrastructure/mappers/book-mappers'
import {
  sanitizeBookId,
  sanitizeSearchQuery,
  sanitizeSubjectValue,
} from '@/infrastructure/security/input-sanitizers'

interface SearchBooksParams {
  query: string
  subject?: string
  limit?: number
  signal?: AbortSignal
}

interface OpenLibrarySearchResponse {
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

interface OpenLibrarySubjectResponse {
  works: Array<{
    key: string
    title?: string
    authors?: Array<{ name?: string }>
    first_publish_year?: number
    subject?: string[]
    cover_id?: number
    edition_count?: number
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

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Open Library request failed with status ${response.status}.`)
  }

  return (await response.json()) as T
}

function normalizeSubjectLabel(subject: string) {
  return subject.replaceAll('_', ' ').toLowerCase()
}

function normalizeSubjectForUrl(subject: string) {
  return sanitizeSubjectValue(subject)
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
  const limit = options?.limit ?? DEFAULT_LIMIT
  const normalizedSubject = normalizeSubjectForUrl(subject)
  const requestSubject = normalizedSubject === 'all' ? 'fiction' : normalizedSubject
  const payload = await requestJson<OpenLibrarySubjectResponse>(
    `${OPEN_LIBRARY_BASE_URL}/subjects/${requestSubject}.json?limit=${limit}`,
    options?.signal
  )

  return payload.works.map(mapSubjectWorkToBook)
}

export async function searchOpenLibraryBooks({
  query,
  subject,
  limit = DEFAULT_LIMIT,
  signal,
}: SearchBooksParams): Promise<Book[]> {
  const normalizedQuery = sanitizeSearchQuery(query)
  const normalizedSubject = sanitizeSubjectValue(subject)

  if (!normalizedQuery) {
    const defaultSubject =
      normalizedSubject && normalizedSubject !== 'all' ? normalizedSubject : 'fiction'
    return getBooksBySubject(defaultSubject, { limit, signal })
  }

  const payload = await requestJson<OpenLibrarySearchResponse>(
    `${OPEN_LIBRARY_BASE_URL}/search.json?q=${encodeURIComponent(normalizedQuery)}&limit=${limit}`,
    signal
  )

  const books = payload.docs.map(mapOpenLibraryDocToBook)
  return books.filter((book) => matchesSubject(book, normalizedSubject))
}

export async function getOpenLibraryBookDetails(
  bookId: string,
  signal?: AbortSignal
): Promise<Book | null> {
  const sanitizedBookId = sanitizeBookId(bookId)

  if (!sanitizedBookId) {
    return null
  }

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
    ...ratings,
    ...inventory,
  }
}

export async function getRelatedBooks(
  subjects: string[],
  excludedBookId: string,
  signal?: AbortSignal
): Promise<Book[]> {
  const firstSubject = subjects[0]

  if (!firstSubject) {
    return []
  }

  const books = await getBooksBySubject(firstSubject, { limit: 8, signal })
  return books.filter((book) => book.id !== excludedBookId).slice(0, 4)
}

export async function getFeaturedShelves(
  shelves: FeaturedShelf[],
  signal?: AbortSignal
): Promise<Array<FeaturedShelf & { books: Book[] }>> {
  const results = await Promise.all(
    shelves.map(async (shelf) => ({
      ...shelf,
      books: await getBooksBySubject(shelf.subject, { limit: 4, signal }),
    }))
  )

  return results
}
