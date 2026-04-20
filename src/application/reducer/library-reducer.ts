import type { LibraryState, Loan, ReadingEntry } from '@/domain/models/library'

export type LibraryAction =
  | { type: 'hydrate'; payload: LibraryState }
  | { type: 'borrow-book'; payload: Loan }
  | { type: 'return-book'; payload: { loanId: string; returnedAt: string } }
  | { type: 'save-reading-entry'; payload: ReadingEntry }
  | { type: 'remove-reading-entry'; payload: { entryId: string } }

export const initialLibraryState: LibraryState = {
  loans: [],
  readingEntries: [],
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
