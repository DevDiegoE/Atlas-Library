import type { Book, BookSnapshot } from '@/domain/models/library'

interface OpenLibrarySearchDoc {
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
}

interface OpenLibrarySubjectWork {
  key: string
  title?: string
  authors?: Array<{ name?: string }>
  first_publish_year?: number
  subject?: string[]
  cover_id?: number
  edition_count?: number
}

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

interface Inventory {
  availableCopies: number
  totalCopies: number
  availability: 'available' | 'unavailable'
}

function hashString(value: string) {
  return value.split('').reduce((accumulator, character) => {
    return (accumulator * 31 + character.charCodeAt(0)) % 100000
  }, 7)
}

export function buildInventorySeed(id: string): Inventory {
  const seed = hashString(id)
  const totalCopies = 3 + (seed % 5)
  const availableCopies = seed % (totalCopies + 1)

  return {
    totalCopies,
    availableCopies,
    availability: availableCopies > 0 ? 'available' : 'unavailable',
  }
}

export function buildSyntheticRating(id: string) {
  const seed = hashString(id)
  const average = 3.8 + (seed % 12) / 10
  const ratingsCount = 120 + (seed % 3400)

  return {
    ratingsAverage: Math.min(4.9, Number(average.toFixed(1))),
    ratingsCount,
  }
}

function buildCoverUrl(coverId?: number) {
  if (!coverId) {
    return 'https://placehold.co/640x960/F4EDE3/20423A?text=Atlas+Library'
  }

  return `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
}

function buildGoogleCoverUrl(
  imageLinks?: NonNullable<GoogleBooksVolume['volumeInfo']>['imageLinks']
) {
  const candidate =
    imageLinks?.extraLarge ??
    imageLinks?.large ??
    imageLinks?.medium ??
    imageLinks?.thumbnail ??
    imageLinks?.smallThumbnail ??
    imageLinks?.small

  if (!candidate) {
    return 'https://placehold.co/640x960/F4EDE3/20423A?text=Atlas+Library'
  }

  return candidate.replace('http://', 'https://')
}

function normalizeGoogleSubjects(categories?: string[]) {
  return Array.from(
    new Set(
      (categories ?? [])
        .flatMap((category) => category.split('/'))
        .map((segment) => segment.trim())
        .filter(Boolean)
    )
  ).slice(0, 6)
}

function buildGoogleBookId(volumeId: string) {
  return `gb_${volumeId}`
}

function pickGoogleIsbn(
  identifiers?: Array<{
    type?: string
    identifier?: string
  }>
) {
  const isbn13 = identifiers?.find((identifier) => identifier.type === 'ISBN_13')

  if (isbn13?.identifier) {
    return isbn13.identifier
  }

  return identifiers?.[0]?.identifier
}

export function mapOpenLibraryDocToBook(doc: OpenLibrarySearchDoc): Book {
  const inventory = buildInventorySeed(doc.key)
  const ratings = doc.ratings_average
    ? {
        ratingsAverage: Number(doc.ratings_average.toFixed(1)),
        ratingsCount: doc.ratings_count ?? buildSyntheticRating(doc.key).ratingsCount,
      }
    : buildSyntheticRating(doc.key)

  return {
    id: doc.key.replace('/works/', ''),
    workKey: doc.key,
    title: doc.title ?? 'Untitled',
    subtitle: doc.subtitle,
    author: doc.author_name?.[0] ?? 'Unknown author',
    authors: doc.author_name ?? ['Unknown author'],
    coverUrl: buildCoverUrl(doc.cover_i),
    description: 'Detailed description will be loaded in the book view.',
    publishedYear: doc.first_publish_year,
    subjects: doc.subject?.slice(0, 6) ?? [],
    languages: doc.language ?? [],
    publishers: doc.publisher?.slice(0, 2) ?? [],
    isbn: doc.isbn?.[0],
    editionCount: doc.edition_count,
    sourceUrl: `https://openlibrary.org${doc.key}`,
    ...ratings,
    ...inventory,
  }
}

export function mapSubjectWorkToBook(work: OpenLibrarySubjectWork): Book {
  const inventory = buildInventorySeed(work.key)
  const ratings = buildSyntheticRating(work.key)

  return {
    id: work.key.replace('/works/', ''),
    workKey: work.key,
    title: work.title ?? 'Untitled',
    author: work.authors?.[0]?.name ?? 'Unknown author',
    authors: work.authors?.map((author) => author.name ?? 'Unknown author') ?? [
      'Unknown author',
    ],
    coverUrl: buildCoverUrl(work.cover_id),
    description: 'Detailed description will be loaded in the book view.',
    publishedYear: work.first_publish_year,
    subjects: work.subject?.slice(0, 6) ?? [],
    languages: [],
    publishers: [],
    editionCount: work.edition_count,
    sourceUrl: `https://openlibrary.org${work.key}`,
    ...ratings,
    ...inventory,
  }
}

export function mapGoogleVolumeToBook(volume: GoogleBooksVolume): Book {
  const volumeInfo = volume.volumeInfo ?? {}
  const routeId = buildGoogleBookId(volume.id)
  const inventory = buildInventorySeed(routeId)
  const ratings = volumeInfo.averageRating
    ? {
        ratingsAverage: Number(volumeInfo.averageRating.toFixed(1)),
        ratingsCount: volumeInfo.ratingsCount ?? buildSyntheticRating(routeId).ratingsCount,
      }
    : buildSyntheticRating(routeId)

  return {
    id: routeId,
    workKey: `/google-books/${volume.id}`,
    title: volumeInfo.title ?? 'Untitled',
    subtitle: volumeInfo.subtitle,
    author: volumeInfo.authors?.[0] ?? 'Unknown author',
    authors: volumeInfo.authors ?? ['Unknown author'],
    coverUrl: buildGoogleCoverUrl(volumeInfo.imageLinks),
    description: volumeInfo.description ?? 'Detailed description will be loaded in the book view.',
    publishedYear: volumeInfo.publishedDate
      ? Number.parseInt(volumeInfo.publishedDate, 10) || undefined
      : undefined,
    firstPublishDate: volumeInfo.publishedDate,
    pageCount: volumeInfo.pageCount,
    subjects: normalizeGoogleSubjects(volumeInfo.categories),
    languages: volumeInfo.language ? [volumeInfo.language.toUpperCase()] : [],
    publishers: volumeInfo.publisher ? [volumeInfo.publisher] : [],
    isbn: pickGoogleIsbn(volumeInfo.industryIdentifiers),
    previewUrl: volumeInfo.previewLink?.replace('http://', 'https://'),
    sourceUrl: (
      volumeInfo.infoLink ?? volumeInfo.canonicalVolumeLink
    )?.replace('http://', 'https://'),
    ...ratings,
    ...inventory,
  }
}

export function toBookSnapshot(book: Book): BookSnapshot {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    coverUrl: book.coverUrl,
    publishedYear: book.publishedYear,
    subjects: book.subjects,
  }
}
