import {
  initialLibraryState,
  libraryReducer,
  normalizeLibraryState,
} from '@/application/reducer/library-reducer'
import type { Loan, ReadingEntry, Reservation } from '@/domain/models/library'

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

const sampleReservation: Reservation = {
  id: 'reservation-1',
  bookId: 'OL2W',
  book: {
    id: 'OL2W',
    title: 'Reserved Book',
    author: 'Alex Roe',
    coverUrl: 'https://example.com/reserved-cover.jpg',
    subjects: ['history'],
  },
  reservedAt: '2026-04-02T00:00:00.000Z',
  status: 'active',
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
      reservations: [],
    })

    expect(normalized.loans[0].status).toBe('overdue')
  })

  it('stores and updates reservations', () => {
    const withReservation = libraryReducer(initialLibraryState, {
      type: 'save-reservation',
      payload: sampleReservation,
    })

    expect(withReservation.reservations).toHaveLength(1)
    expect(withReservation.reservations[0].status).toBe('active')

    const fulfilledReservation = libraryReducer(withReservation, {
      type: 'fulfill-reservation',
      payload: {
        reservationId: sampleReservation.id,
        fulfilledAt: '2026-04-10T00:00:00.000Z',
      },
    })

    expect(fulfilledReservation.reservations[0].status).toBe('fulfilled')
  })
})
