import {
  initialLibraryState,
  normalizeLibraryState,
} from '@/application/reducer/library-reducer'
import type {
  BookSnapshot,
  LibraryState,
  Loan,
  ReadingEntry,
} from '@/domain/models/library'

const STORAGE_KEY = 'atlas-library-state'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isBookSnapshot(value: unknown): value is BookSnapshot {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.author === 'string' &&
    typeof value.coverUrl === 'string' &&
    Array.isArray(value.subjects)
  )
}

function isLoan(value: unknown): value is Loan {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.bookId === 'string' &&
    typeof value.borrowedAt === 'string' &&
    typeof value.dueDate === 'string' &&
    typeof value.status === 'string' &&
    isBookSnapshot(value.book)
  )
}

function isReadingEntry(value: unknown): value is ReadingEntry {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.bookId === 'string' &&
    typeof value.status === 'string' &&
    typeof value.progress === 'number' &&
    typeof value.addedAt === 'string' &&
    isBookSnapshot(value.book)
  )
}

export function loadLibraryState(): LibraryState | null {
  if (typeof window === 'undefined') {
    return null
  }

  const rawValue = window.localStorage.getItem(STORAGE_KEY)

  if (!rawValue) {
    return null
  }

  try {
    const parsed = JSON.parse(rawValue) as Partial<LibraryState>

    const state: LibraryState = {
      loans: Array.isArray(parsed.loans) ? parsed.loans.filter(isLoan) : [],
      readingEntries: Array.isArray(parsed.readingEntries)
        ? parsed.readingEntries.filter(isReadingEntry)
        : [],
    }

    return normalizeLibraryState(state)
  } catch {
    return initialLibraryState
  }
}

export function saveLibraryState(state: LibraryState) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(normalizeLibraryState(state))
  )
}
