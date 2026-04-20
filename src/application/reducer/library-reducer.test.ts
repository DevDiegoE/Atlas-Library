import {
  initialLibraryState,
  libraryReducer,
  normalizeLibraryState,
} from '@/application/reducer/library-reducer'
import type { Loan, ReadingEntry } from '@/domain/models/library'

const sampleLoan: Loan = {
  id: 'loan-1',
  bookId: 'OL1W',
  book: {
    id: 'OL1W',
    title: 'Sample Book',
    author: 'Jane Doe',
    coverUrl: 'https://example.com/cover.jpg',
    subjects: ['fiction'],
  },
  borrowedAt: '2026-04-01T00:00:00.000Z',
  dueDate: '2099-04-14T00:00:00.000Z',
  status: 'active',
}

const sampleEntry: ReadingEntry = {
  id: 'reading-1',
  bookId: 'OL1W',
  book: sampleLoan.book,
  status: 'reading',
  progress: 25,
  addedAt: '2026-04-01T00:00:00.000Z',
  startedAt: '2026-04-02T00:00:00.000Z',
}

describe('libraryReducer', () => {
  it('adds active loans and reading entries', () => {
    const withLoan = libraryReducer(initialLibraryState, {
      type: 'borrow-book',
      payload: sampleLoan,
    })

    expect(withLoan.loans).toHaveLength(1)
    expect(withLoan.loans[0].status).toBe('active')

    const withEntry = libraryReducer(withLoan, {
      type: 'save-reading-entry',
      payload: sampleEntry,
    })

    expect(withEntry.readingEntries).toHaveLength(1)
    expect(withEntry.readingEntries[0].progress).toBe(25)
  })

  it('marks loans as returned', () => {
    const state = {
      ...initialLibraryState,
      loans: [sampleLoan],
    }

    const nextState = libraryReducer(state, {
      type: 'return-book',
      payload: {
        loanId: sampleLoan.id,
        returnedAt: '2026-04-03T00:00:00.000Z',
      },
    })

    expect(nextState.loans[0].status).toBe('returned')
    expect(nextState.loans[0].returnedAt).toBe('2026-04-03T00:00:00.000Z')
  })

  it('normalizes overdue loans on hydration', () => {
    const normalized = normalizeLibraryState({
      loans: [
        {
          ...sampleLoan,
          dueDate: '2020-01-01T00:00:00.000Z',
          status: 'active',
        },
      ],
      readingEntries: [],
    })

    expect(normalized.loans[0].status).toBe('overdue')
  })
})
