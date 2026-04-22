import { useMemo } from 'react'
import { useLibraryState } from '@/application/context/use-library-context'

export function useReservations() {
  const { reservations } = useLibraryState()

  return useMemo(
    () => ({
      reservations,
      activeReservations: reservations.filter(
        (reservation) => reservation.status === 'active'
      ),
      fulfilledReservations: reservations.filter(
        (reservation) => reservation.status === 'fulfilled'
      ),
      cancelledReservations: reservations.filter(
        (reservation) => reservation.status === 'cancelled'
      ),
      hasActiveReservationForBook: (bookId: string) =>
        reservations.some(
          (reservation) =>
            reservation.bookId === bookId && reservation.status === 'active'
        ),
    }),
    [reservations]
  )
}
