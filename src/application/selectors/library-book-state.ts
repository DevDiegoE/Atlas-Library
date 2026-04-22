import type { Book, LibraryState } from '@/domain/models/library'

function getActiveLoanCountForBook(state: LibraryState, bookId: string) {
  return state.loans.filter(
    (loan) =>
      loan.bookId === bookId &&
      (loan.status === 'active' || loan.status === 'overdue')
  ).length
}

export function applyLibraryStateToBook(
  book: Book,
  state: LibraryState
): Book {
  const activeLoanCount = getActiveLoanCountForBook(state, book.id)
  const availableCopies = Math.max(0, book.availableCopies - activeLoanCount)

  return {
    ...book,
    availableCopies,
    availability: availableCopies > 0 ? 'available' : 'unavailable',
  }
}

export function applyLibraryStateToBooks(
  books: Book[],
  state: LibraryState
): Book[] {
  return books.map((book) => applyLibraryStateToBook(book, state))
}
