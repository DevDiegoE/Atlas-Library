import { useMemo } from 'react'
import { useLibraryDispatch, useLibraryState } from '@/application/context/use-library-context'
import { toBookSnapshot } from '@/infrastructure/mappers/book-mappers'
import type {
  Book,
  Loan,
  ReadingEntry,
  ReadingStatus,
  Reservation,
} from '@/domain/models/library'

function createId(prefix: string) {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function createDueDate() {
  const date = new Date()
  date.setDate(date.getDate() + 14)
  return date.toISOString()
}

export function useLibraryActions() {
  const state = useLibraryState()
  const dispatch = useLibraryDispatch()

  return useMemo(() => {
    function borrowBook(book: Book) {
      const existingActiveLoan = state.loans.find(
        (loan) =>
          loan.bookId === book.id &&
          (loan.status === 'active' || loan.status === 'overdue')
      )
      const activeReservation = state.reservations.find(
        (reservation) =>
          reservation.bookId === book.id && reservation.status === 'active'
      )

      if (existingActiveLoan) {
        return { ok: false as const, reason: 'already-borrowed' as const }
      }

      if (book.availableCopies === 0) {
        return { ok: false as const, reason: 'unavailable' as const }
      }

      const loan: Loan = {
        id: createId('loan'),
        bookId: book.id,
        book: toBookSnapshot(book),
        borrowedAt: new Date().toISOString(),
        dueDate: createDueDate(),
        status: 'active',
      }

      dispatch({ type: 'borrow-book', payload: loan })

      if (activeReservation) {
        dispatch({
          type: 'fulfill-reservation',
          payload: {
            reservationId: activeReservation.id,
            fulfilledAt: new Date().toISOString(),
          },
        })
      }

      return { ok: true as const, loan }
    }

    function returnBook(loanId: string) {
      dispatch({
        type: 'return-book',
        payload: {
          loanId,
          returnedAt: new Date().toISOString(),
        },
      })
    }

    function reserveBook(book: Book) {
      const existingActiveLoan = state.loans.find(
        (loan) =>
          loan.bookId === book.id &&
          (loan.status === 'active' || loan.status === 'overdue')
      )
      const existingReservation = state.reservations.find(
        (reservation) =>
          reservation.bookId === book.id && reservation.status === 'active'
      )

      if (existingActiveLoan) {
        return { ok: false as const, reason: 'already-borrowed' as const }
      }

      if (existingReservation) {
        return { ok: false as const, reason: 'already-reserved' as const }
      }

      if (book.availableCopies > 0) {
        return { ok: false as const, reason: 'available-now' as const }
      }

      const reservation: Reservation = {
        id: createId('reservation'),
        bookId: book.id,
        book: toBookSnapshot(book),
        reservedAt: new Date().toISOString(),
        status: 'active',
      }

      dispatch({ type: 'save-reservation', payload: reservation })
      return { ok: true as const, reservation }
    }

    function cancelReservation(reservationId: string) {
      dispatch({
        type: 'cancel-reservation',
        payload: {
          reservationId,
          cancelledAt: new Date().toISOString(),
        },
      })
    }

    function saveReadingEntry(
      book: Book,
      status: ReadingStatus,
      progress?: number
    ) {
      const existingEntry = state.readingEntries.find(
        (entry) => entry.bookId === book.id
      )

      const now = new Date().toISOString()
      const nextProgress =
        typeof progress === 'number'
          ? progress
          : status === 'completed'
            ? 100
            : existingEntry?.progress ?? 0

      const entry: ReadingEntry = {
        id: existingEntry?.id ?? createId('reading'),
        bookId: book.id,
        book: toBookSnapshot(book),
        status,
        progress: status === 'wishlist' ? 0 : nextProgress,
        addedAt: existingEntry?.addedAt ?? now,
        startedAt:
          status === 'reading'
            ? existingEntry?.startedAt ?? now
            : existingEntry?.startedAt,
        completedAt: status === 'completed' ? now : undefined,
      }

      dispatch({ type: 'save-reading-entry', payload: entry })
      return entry
    }

    function updateReadingProgress(entryId: string, progress: number) {
      const existingEntry = state.readingEntries.find((entry) => entry.id === entryId)

      if (!existingEntry) {
        return
      }

      const normalizedProgress = Math.max(0, Math.min(100, progress))
      const status = normalizedProgress >= 100 ? 'completed' : 'reading'

      const updatedEntry: ReadingEntry = {
        ...existingEntry,
        progress: normalizedProgress,
        status,
        startedAt: existingEntry.startedAt ?? new Date().toISOString(),
        completedAt: normalizedProgress >= 100 ? new Date().toISOString() : undefined,
      }

      dispatch({ type: 'save-reading-entry', payload: updatedEntry })
    }

    function removeReadingEntry(entryId: string) {
      dispatch({ type: 'remove-reading-entry', payload: { entryId } })
    }

    return {
      borrowBook,
      reserveBook,
      cancelReservation,
      returnBook,
      saveReadingEntry,
      updateReadingProgress,
      removeReadingEntry,
    }
  }, [dispatch, state.loans, state.readingEntries, state.reservations])
}
