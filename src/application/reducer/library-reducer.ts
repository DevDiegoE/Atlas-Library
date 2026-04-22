import type {
  LibraryState,
  Loan,
  ReadingEntry,
  Reservation,
} from '@/domain/models/library'

export type LibraryAction =
  | { type: 'hydrate'; payload: LibraryState }
  | { type: 'borrow-book'; payload: Loan }
  | { type: 'return-book'; payload: { loanId: string; returnedAt: string } }
  | { type: 'save-reservation'; payload: Reservation }
  | {
      type: 'cancel-reservation'
      payload: { reservationId: string; cancelledAt: string }
    }
  | {
      type: 'fulfill-reservation'
      payload: { reservationId: string; fulfilledAt: string }
    }
  | { type: 'save-reading-entry'; payload: ReadingEntry }
  | { type: 'remove-reading-entry'; payload: { entryId: string } }

export const initialLibraryState: LibraryState = {
  loans: [],
  readingEntries: [],
  reservations: [],
}

function normalizeLoanStatus(loan: Loan): Loan {
  if (loan.returnedAt || loan.status === 'returned') {
    return { ...loan, status: 'returned' }
  }

  const isOverdue = new Date(loan.dueDate).getTime() < Date.now()
  return { ...loan, status: isOverdue ? 'overdue' : 'active' }
}

export function normalizeLibraryState(state: LibraryState): LibraryState {
  return {
    loans: state.loans.map(normalizeLoanStatus),
    readingEntries: state.readingEntries,
    reservations: state.reservations,
  }
}

export function libraryReducer(
  state: LibraryState,
  action: LibraryAction
): LibraryState {
  switch (action.type) {
    case 'hydrate':
      return normalizeLibraryState(action.payload)
    case 'borrow-book':
      return normalizeLibraryState({
        ...state,
        loans: [action.payload, ...state.loans],
      })
    case 'return-book':
      return normalizeLibraryState({
        ...state,
        loans: state.loans.map((loan) =>
          loan.id === action.payload.loanId
            ? {
                ...loan,
                returnedAt: action.payload.returnedAt,
                status: 'returned',
              }
            : loan
        ),
      })
    case 'save-reservation': {
      const otherReservations = state.reservations.filter(
        (reservation) => reservation.id !== action.payload.id
      )

      return {
        ...state,
        reservations: [action.payload, ...otherReservations],
      }
    }
    case 'cancel-reservation':
      return {
        ...state,
        reservations: state.reservations.map((reservation) =>
          reservation.id === action.payload.reservationId
            ? {
                ...reservation,
                cancelledAt: action.payload.cancelledAt,
                status: 'cancelled',
              }
            : reservation
        ),
      }
    case 'fulfill-reservation':
      return {
        ...state,
        reservations: state.reservations.map((reservation) =>
          reservation.id === action.payload.reservationId
            ? {
                ...reservation,
                fulfilledAt: action.payload.fulfilledAt,
                status: 'fulfilled',
              }
            : reservation
        ),
      }
    case 'save-reading-entry': {
      const otherEntries = state.readingEntries.filter(
        (entry) => entry.id !== action.payload.id
      )

      return {
        ...state,
        readingEntries: [action.payload, ...otherEntries],
      }
    }
    case 'remove-reading-entry':
      return {
        ...state,
        readingEntries: state.readingEntries.filter(
          (entry) => entry.id !== action.payload.entryId
        ),
      }
    default:
      return state
  }
}
