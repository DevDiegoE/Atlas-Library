import {
  AlertTriangle,
  ArrowUpRight,
  BookCheck,
  BookOpen,
  Clock3,
  LibraryBig,
  RotateCcw,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLibraryActions } from '@/hooks/use-library-actions'
import { useLoans } from '@/hooks/use-loans'
import { useReservations } from '@/hooks/use-reservations'
import { EmptyState } from '@/presentation/components/empty-state'
import { formatDate, formatRelativeDueDate } from '@/presentation/utils/formatters'

type LibraryTab = 'active' | 'overdue' | 'history' | 'reservations'

function getActiveTab(value: string | null): LibraryTab {
  if (value === 'overdue' || value === 'history' || value === 'reservations') {
    return value
  }

  return 'active'
}

export function MyLibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = getActiveTab(searchParams.get('tab'))
  const { activeLoans, overdueLoans, returnedLoans } = useLoans()
  const { activeReservations } = useReservations()
  const { cancelReservation, returnBook } = useLibraryActions()

  const tabs: Array<{ id: LibraryTab; label: string; count: number }> = [
    { id: 'active', label: 'Active loans', count: activeLoans.length },
    { id: 'overdue', label: 'Overdue', count: overdueLoans.length },
    { id: 'history', label: 'History', count: returnedLoans.length },
    {
      id: 'reservations',
      label: 'Reservations',
      count: activeReservations.length,
    },
  ]

  const currentLoanRecords =
    activeTab === 'active'
      ? activeLoans
      : activeTab === 'overdue'
        ? overdueLoans
        : returnedLoans
  const currentRecordCount =
    activeTab === 'reservations' ? activeReservations.length : currentLoanRecords.length
  const activeTabId = `library-tab-${activeTab}`
  const panelId = 'library-tab-panel'

  function setTab(tab: LibraryTab) {
    const nextParams = new URLSearchParams(searchParams)

    if (tab === 'active') {
      nextParams.delete('tab')
    } else {
      nextParams.set('tab', tab)
    }

    setSearchParams(nextParams, { replace: true })
  }

  return (
    <div className="page page--library">
      <section className="page-header-bar">
        <div className="container page-header-bar__inner">
          <h1>My Library</h1>
          <p>Manage your borrowed books and loan history</p>
        </div>
      </section>

      <section className="content-section content-section--compact">
        <div className="container">
          <div className="stats-cards">
            <article className="stats-card">
              <span className="stats-card__icon">
                <BookOpen size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{activeLoans.length}</strong>
                <p>Active Loans</p>
              </div>
            </article>
            <article className="stats-card">
              <span className="stats-card__icon stats-card__icon--danger">
                <AlertTriangle size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{overdueLoans.length}</strong>
                <p>Overdue</p>
              </div>
            </article>
            <article className="stats-card">
              <span className="stats-card__icon stats-card__icon--accent">
                <BookCheck size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{returnedLoans.length}</strong>
                <p>Books Returned</p>
              </div>
            </article>
            <article className="stats-card">
              <span className="stats-card__icon">
                <LibraryBig size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{activeReservations.length}</strong>
                <p>Reservations</p>
              </div>
            </article>
          </div>

          <div className="tabs tabs--underline" role="tablist" aria-label="Library sections">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                id={`library-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={panelId}
                className={
                  activeTab === tab.id
                    ? 'tabs__button tabs__button--underline-active'
                    : 'tabs__button tabs__button--underline'
                }
                onClick={() => setTab(tab.id)}
              >
                <span>{tab.label}</span>
                <strong>{tab.count}</strong>
              </button>
            ))}
          </div>

          <div id={panelId} role="tabpanel" aria-labelledby={activeTabId}>
            {currentRecordCount === 0 ? (
              <EmptyState
                icon={<BookOpen size={28} aria-hidden="true" />}
                title={
                  activeTab === 'reservations'
                    ? 'No active reservations yet.'
                    : 'No books in this shelf yet.'
                }
                description={
                  activeTab === 'reservations'
                    ? 'Reserve unavailable titles from the details page to keep them in your queue.'
                    : 'Borrow a title from the catalog to populate your library workspace.'
                }
                actionLabel="Browse the catalog"
                actionTo="/catalog"
              />
            ) : (
              <div className="record-list">
                {activeTab === 'reservations'
                  ? activeReservations.map((reservation) => (
                      <article key={reservation.id} className="record-row">
                        <div className="record-row__cover">
                          <img
                            src={reservation.book.coverUrl}
                            alt={`Cover for ${reservation.book.title}`}
                          />
                        </div>

                        <div className="record-row__body">
                          <div className="record-row__header">
                            <div>
                              <h3>{reservation.book.title}</h3>
                              <p className="record-row__author">{reservation.book.author}</p>
                            </div>

                            <span className="status-badge status-badge--reading">
                              {reservation.status}
                            </span>
                          </div>

                          <div className="record-row__meta">
                            <span>
                              <Clock3 size={14} aria-hidden="true" />
                              Reserved {formatDate(reservation.reservedAt)}
                            </span>
                            <span>
                              <AlertTriangle size={14} aria-hidden="true" />
                              Waiting for the next available copy.
                            </span>
                          </div>
                        </div>

                        <div className="record-row__actions">
                          <button
                            className="button button--secondary"
                            type="button"
                            onClick={() => cancelReservation(reservation.id)}
                          >
                            <RotateCcw size={15} aria-hidden="true" />
                            <span>Cancel</span>
                          </button>

                          <Link className="text-link" to={`/book/${reservation.bookId}`}>
                            <span>View details</span>
                            <ArrowUpRight size={15} aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    ))
                  : currentLoanRecords.map((loan) => (
                      <article key={loan.id} className="record-row">
                        <div className="record-row__cover">
                          <img src={loan.book.coverUrl} alt={`Cover for ${loan.book.title}`} />
                        </div>

                        <div className="record-row__body">
                          <div className="record-row__header">
                            <div>
                              <h3>{loan.book.title}</h3>
                              <p className="record-row__author">{loan.book.author}</p>
                            </div>

                            <span
                              className={
                                loan.status === 'returned'
                                  ? 'status-badge status-badge--reading'
                                  : loan.status === 'overdue'
                                    ? 'status-badge'
                                    : 'status-badge status-badge--available'
                              }
                            >
                              {loan.status}
                            </span>
                          </div>

                          <div className="record-row__meta">
                            <span>
                              <Clock3 size={14} aria-hidden="true" />
                              Borrowed {formatDate(loan.borrowedAt)}
                            </span>
                            <span>
                              <AlertTriangle size={14} aria-hidden="true" />
                              {loan.status === 'returned'
                                ? `Returned ${formatDate(loan.returnedAt)}`
                                : formatRelativeDueDate(loan.dueDate)}
                            </span>
                          </div>
                        </div>

                        <div className="record-row__actions">
                          {loan.status !== 'returned' ? (
                            <button
                              className="button button--secondary"
                              type="button"
                              onClick={() => returnBook(loan.id)}
                            >
                              <RotateCcw size={15} aria-hidden="true" />
                              <span>Return</span>
                            </button>
                          ) : null}

                          <Link className="text-link" to={`/book/${loan.bookId}`}>
                            <span>View details</span>
                            <ArrowUpRight size={15} aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
