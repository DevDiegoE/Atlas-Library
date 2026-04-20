export interface Book {
  id: string
  workKey: string
  title: string
  subtitle?: string
  author: string
  authors: string[]
  coverUrl: string
  description: string
  publishedYear?: number
  firstPublishDate?: string
  pageCount?: number
  editionCount?: number
  subjects: string[]
  languages: string[]
  publishers: string[]
  isbn?: string
  ratingsAverage?: number
  ratingsCount?: number
  availability: 'available' | 'unavailable'
  availableCopies: number
  totalCopies: number
}

export interface BookSnapshot {
  id: string
  title: string
  author: string
  coverUrl: string
  publishedYear?: number
  subjects: string[]
}

export interface Loan {
  id: string
  bookId: string
  book: BookSnapshot
  borrowedAt: string
  dueDate: string
  returnedAt?: string
  status: 'active' | 'returned' | 'overdue'
}

export type ReadingStatus = 'reading' | 'completed' | 'wishlist'

export interface ReadingEntry {
  id: string
  bookId: string
  book: BookSnapshot
  status: ReadingStatus
  progress: number
  addedAt: string
  startedAt?: string
  completedAt?: string
}

export interface LibraryState {
  loans: Loan[]
  readingEntries: ReadingEntry[]
}

export type CatalogSortOption =
  | 'relevance'
  | 'title'
  | 'author'
  | 'year'
  | 'popularity'
  | 'rating'
export type CatalogViewMode = 'grid' | 'list'

export interface SubjectOption {
  label: string
  value: string
}

export interface FeaturedShelf {
  id: string
  title: string
  description: string
  subject: string
}
