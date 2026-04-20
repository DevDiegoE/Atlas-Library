import { useMemo } from 'react'
import { useLibraryState } from '@/application/context/use-library-context'

export function useLoans() {
  const { loans } = useLibraryState()

  return useMemo(
      () => ({
        loans,
        activeLoans: loans.filter((loan) => loan.status === 'active'),
        overdueLoans: loans.filter((loan) => loan.status === 'overdue'),
        returnedLoans: loans.filter((loan) => loan.status === 'returned'),
        hasLoanForBook: (bookId: string) =>
          loans.some(
            (loan) =>
              loan.bookId === bookId &&
              (loan.status === 'active' || loan.status === 'overdue')
          ),
      }),
      [loans]
    )
}
