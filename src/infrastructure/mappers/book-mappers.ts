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
