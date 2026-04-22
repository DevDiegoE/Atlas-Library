import {
  ArrowUpRight,
  BookCheck,
  BookOpen,
  Bookmark,
  CalendarDays,
  Clock3,
  LibraryBig,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/application/context/use-auth-context'
import { useLibraryState } from '@/application/context/use-library-context'
import { useBookDetails } from '@/hooks/use-book-details'
import { useLibraryActions } from '@/hooks/use-library-actions'
import { BookCard } from '@/presentation/components/book-card'
import { EmptyState } from '@/presentation/components/empty-state'
import { formatDate, formatRelativeDueDate } from '@/presentation/utils/formatters'

export function BookDetailsPage() {
  const { bookId } = useParams()
  const { book, relatedBooks, isLoading, error } = useBookDetails(bookId)
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { loans, readingEntries, reservations } = useLibraryState()
  const [actionMessage, setActionMessage] = useState('')
  const {
    borrowBook,
    reserveBook,
    cancelReservation,
    returnBook,
    saveReadingEntry,
    updateReadingProgress,
  } =
    useLibraryActions()

  const activeLoan = loans.find(
    (loan) =>
      loan.bookId === bookId &&
      (loan.status === 'active' || loan.status === 'overdue')
  )
  const activeReservation = reservations.find(
    (reservation) =>
      reservation.bookId === bookId && reservation.status === 'active'
  )
  const readingEntry = readingEntries.find((entry) => entry.bookId === bookId)
  const readingStatusLabel = readingEntry
    ? readingEntry.status === 'reading'
      ? `${readingEntry.progress}% complete`
      : readingEntry.status === 'completed'
        ? 'Completed'
        : 'Saved to wishlist'
    : 'Not in your tracker yet'
  const previewUrl = book?.previewUrl
  const sourceUrl =
    book?.sourceUrl && book.sourceUrl !== previewUrl ? book.sourceUrl : undefined

  function redirectToLogin() {
    navigate('/auth/login', {
      state: {
        from: `${location.pathname}${location.search}${location.hash}`,
      },
    })
  }

  function handleBorrow() {
    if (!book) {
      return
    }

    if (!user) {
      redirectToLogin()
      return
    }

    const result = borrowBook(book)

    if (!result.ok) {
      setActionMessage(
        result.reason === 'already-borrowed'
          ? 'You already have this title checked out.'
          : 'This title is still unavailable. Reserve it instead.'
      )
      return
    }

    setActionMessage(
      activeReservation
        ? 'Your reservation was fulfilled and the loan has started.'
        : 'Loan created successfully. The due date has been set for 14 days.'
    )
  }

  function handleReserve() {
    if (!book) {
      return
    }

    if (!user) {
      redirectToLogin()
      return
    }

    const result = reserveBook(book)

    if (!result.ok) {
      switch (result.reason) {
        case 'already-borrowed':
          setActionMessage('You already borrowed this title, so no reservation is needed.')
          break
        case 'already-reserved':
          setActionMessage('You already have an active reservation for this title.')
          break
        case 'available-now':
          setActionMessage('This title is available right now, so you can borrow it directly.')
          break
      }
      return
    }

    setActionMessage('Reservation placed. We will keep this title in your queue.')
  }

  function handleSaveReadingStatus(
    nextStatus: 'wishlist' | 'reading' | 'completed',
    progress?: number
  ) {
    if (!book) {
      return
    }

    if (!user) {
      redirectToLogin()
      return
    }

    saveReadingEntry(book, nextStatus, progress)
    setActionMessage('Your reading tracker was updated.')
  }

  if (isLoading) {
    return (
      <div className="page page--detail">
        <section className="content-section content-section--compact">
          <div className="container detail-layout" aria-busy="true" aria-live="polite">
            <div className="detail-cover detail-cover--loading" />
            <div className="detail-main detail-main--loading" />
          </div>
        </section>
      </div>
    )
  }

  if (error || !book) {
    return (
      <div className="page">
        <EmptyState
          title="This title could not be loaded."
          description={error || 'The detail route is ready, but the selected book could not be found.'}
          actionLabel="Back to catalog"
          actionTo="/catalog"
        />
      </div>
    )
  }

  return (
    <div className="page page--detail">
      <section className="detail-breadcrumb">
        <div className="container">
          <Link className="detail-breadcrumb__link" to="/catalog">
            Back to Catalog
          </Link>
        </div>
      </section>

      <section className="content-section content-section--compact">
        <div className="container detail-layout">
          <aside className="detail-cover">
            <img src={book.coverUrl} alt={`Cover for ${book.title}`} />
            <div className="detail-cover__stats">
              <article className="detail-stat-card">
                <strong>{book.ratingsAverage?.toFixed(1) ?? '4.4'}</strong>
                <span>{(book.ratingsCount ?? 0).toLocaleString()} reviews</span>
              </article>
              <article className="detail-stat-card">
                <strong>
                  {book.availableCopies}/{book.totalCopies}
                </strong>
                <span>copies available</span>
              </article>
            </div>
          </aside>

          <section className="detail-main">
            <div className="detail-header">
              <div>
                <span className="detail-genre-chip">
                  {book.subjects[0] ?? 'General collection'}
                </span>
                <h2>{book.title}</h2>
                <p className="detail-author">by {book.author}</p>
              </div>

              <div className="detail-badges">
                <span
                  className={
                    book.availableCopies > 0
                      ? 'status-badge status-badge--available'
                      : 'status-badge'
                  }
                >
                  {book.availableCopies > 0
                    ? `${book.availableCopies} copies available`
                    : 'Currently unavailable'}
                </span>
                {readingEntry ? (
                  <span className="status-badge status-badge--reading">
                    {readingEntry.status}
                  </span>
                ) : null}
              </div>
            </div>

            <p className="detail-description">{book.description}</p>

            <div className="detail-actions">
              {!activeLoan ? (
                activeReservation ? (
                  <>
                    {book.availableCopies > 0 ? (
                      <button
                        className="button button--primary"
                        type="button"
                        onClick={handleBorrow}
                      >
                        <LibraryBig size={16} aria-hidden="true" />
                        <span>{user ? 'Borrow reserved copy' : 'Sign in to borrow'}</span>
                      </button>
                    ) : null}

                    <button
                      className="button button--secondary"
                      type="button"
                      onClick={() => {
                        if (!user) {
                          redirectToLogin()
                          return
                        }

                        cancelReservation(activeReservation.id)
                        setActionMessage('Reservation cancelled.')
                      }}
                    >
                      <BookCheck size={16} aria-hidden="true" />
                      <span>{user ? 'Cancel reservation' : 'Sign in to manage reservation'}</span>
                    </button>
                  </>
                ) : (
                  <button
                    className="button button--primary"
                    type="button"
                    onClick={book.availableCopies > 0 ? handleBorrow : handleReserve}
                  >
                    <LibraryBig size={16} aria-hidden="true" />
                    <span>
                      {!user
                        ? book.availableCopies > 0
                          ? 'Sign in to borrow'
                          : 'Sign in to reserve'
                        : book.availableCopies > 0
                          ? 'Borrow for 14 days'
                          : 'Reserve this title'}
                    </span>
                  </button>
                )
              ) : (
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() => {
                    if (!user) {
                      redirectToLogin()
                      return
                    }

                    returnBook(activeLoan.id)
                    setActionMessage('Loan returned successfully.')
                  }}
                >
                  <BookCheck size={16} aria-hidden="true" />
                  <span>Return current loan</span>
                </button>
              )}

              <button
                className={
                  readingEntry?.status === 'wishlist'
                    ? 'button button--chip button--chip-active'
                    : 'button button--chip'
                }
                type="button"
                onClick={() => handleSaveReadingStatus('wishlist', 0)}
              >
                <Bookmark size={16} aria-hidden="true" />
                <span>Wishlist</span>
              </button>
              <button
                className={
                  readingEntry?.status === 'reading'
                    ? 'button button--chip button--chip-active'
                    : 'button button--chip'
                }
                type="button"
                onClick={() => handleSaveReadingStatus('reading', readingEntry?.progress ?? 12)}
              >
                <BookOpen size={16} aria-hidden="true" />
                <span>Reading</span>
              </button>
              <button
                className={
                  readingEntry?.status === 'completed'
                    ? 'button button--chip button--chip-active'
                    : 'button button--chip'
                }
                type="button"
                onClick={() => handleSaveReadingStatus('completed', 100)}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>Completed</span>
              </button>

              {previewUrl ? (
                <a
                  className="button button--secondary"
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <BookOpen size={16} aria-hidden="true" />
                  <span>Read preview</span>
                </a>
              ) : null}

              {sourceUrl ? (
                <a
                  className="button button--ghost"
                  href={sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ArrowUpRight size={16} aria-hidden="true" />
                  <span>Open source page</span>
                </a>
              ) : null}
            </div>

            {actionMessage ? (
              <p className="detail-feedback" role="status" aria-live="polite">
                {actionMessage}
              </p>
            ) : null}

            <div className="detail-facts">
              <article className="detail-panel">
                <h3>Book Details</h3>
                <dl>
                  <div>
                    <dt>Published</dt>
                    <dd>{book.firstPublishDate ?? book.publishedYear ?? 'Unknown'}</dd>
                  </div>
                  <div>
                    <dt>Pages</dt>
                    <dd>{book.pageCount ?? 'Not listed'}</dd>
                  </div>
                  <div>
                    <dt>Editions</dt>
                    <dd>{book.editionCount ?? 'Unknown'}</dd>
                  </div>
                  <div>
                    <dt>Languages</dt>
                    <dd>{book.languages.join(', ') || 'Not listed'}</dd>
                  </div>
                  <div>
                    <dt>Publisher</dt>
                    <dd>{book.publishers[0] ?? 'Not listed'}</dd>
                  </div>
                  <div>
                    <dt>ISBN</dt>
                    <dd>{book.isbn ?? 'Not listed'}</dd>
                  </div>
                </dl>
              </article>

              <article className="detail-panel">
                <h3>Loan & Reading Status</h3>
                <p className="detail-panel__copy">
                  Track your copy availability, reading progress, and open external previews when
                  the source provides one.
                </p>

                <div className="detail-status-list">
                  <div className="detail-status-item">
                    <span>Availability</span>
                    <strong>
                      {book.availableCopies > 0
                        ? `${book.availableCopies} copies available`
                        : 'Currently unavailable'}
                    </strong>
                  </div>
                  <div className="detail-status-item">
                    <span>Loan</span>
                    <strong>
                      {activeLoan ? `${formatRelativeDueDate(activeLoan.dueDate)}` : 'No active loan'}
                    </strong>
                  </div>
                  <div className="detail-status-item">
                    <span>Reservation</span>
                    <strong>
                      {activeReservation
                        ? `Reserved on ${formatDate(activeReservation.reservedAt)}`
                        : 'No reservation'}
                    </strong>
                  </div>
                  <div className="detail-status-item">
                    <span>Reading tracker</span>
                    <strong>{readingStatusLabel}</strong>
                  </div>
                </div>

                {activeLoan ? (
                  <div className="loan-callout">
                    <p>
                      <Clock3 size={16} aria-hidden="true" />
                      <span>{formatRelativeDueDate(activeLoan.dueDate)}</span>
                    </p>
                    <p>
                      <CalendarDays size={16} aria-hidden="true" />
                      <span>Due on {formatDate(activeLoan.dueDate)}</span>
                    </p>
                  </div>
                ) : null}

                {activeReservation ? (
                  <div className="loan-callout loan-callout--reservation">
                    <p>
                      <Clock3 size={16} aria-hidden="true" />
                      <span>Reserved on {formatDate(activeReservation.reservedAt)}</span>
                    </p>
                    <p>
                      <CalendarDays size={16} aria-hidden="true" />
                      <span>
                        {book.availableCopies > 0
                          ? 'A copy is available now. Borrow it from the action bar.'
                          : 'Waiting for a copy to become available.'}
                      </span>
                    </p>
                  </div>
                ) : null}

                {readingEntry ? (
                  <div className="tracker-card">
                    <div className="tracker-card__top">
                      <strong>{readingEntry.status}</strong>
                      <span>{readingEntry.progress}% complete</span>
                    </div>
                    <input
                      className="progress-slider"
                      type="range"
                      min="0"
                      max="100"
                      value={readingEntry.progress}
                      aria-label={`Reading progress for ${book.title}`}
                      onChange={(event) =>
                        updateReadingProgress(
                          readingEntry.id,
                          Number(event.target.value)
                        )
                      }
                    />
                  </div>
                ) : (
                  <p className="detail-panel__copy">
                    Add this book to your tracker to see progress updates here.
                  </p>
                )}
              </article>
            </div>

            <div className="subject-row">
              {book.subjects.map((subject) => (
                <Link
                  key={subject}
                  className="subject-pill"
                  to={`/catalog?subject=${encodeURIComponent(subject)}`}
                >
                  {subject}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </section>

      {relatedBooks.length > 0 ? (
        <section className="content-section">
          <div className="container">
            <div className="section-heading">
              <div className="section-heading__copy">
                <h2 className="section-heading__title">
                  More in {book.subjects[0] ?? 'this category'}
                </h2>
              </div>
            </div>
            <div className="book-grid">
              {relatedBooks.map((relatedBook) => (
                <BookCard key={relatedBook.id} book={relatedBook} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}
