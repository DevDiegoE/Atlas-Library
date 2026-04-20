import {
  BookCheck,
  BookOpen,
  Bookmark,
  CalendarDays,
  Clock3,
  LibraryBig,
  Sparkles,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useLibraryState } from '@/application/context/use-library-context'
import { useBookDetails } from '@/hooks/use-book-details'
import { useLibraryActions } from '@/hooks/use-library-actions'
import { BookCard } from '@/presentation/components/book-card'
import { EmptyState } from '@/presentation/components/empty-state'
import { formatDate, formatRelativeDueDate } from '@/presentation/utils/formatters'

export function BookDetailsPage() {
  const { bookId } = useParams()
  const { book, relatedBooks, isLoading, error } = useBookDetails(bookId)
  const { loans, readingEntries } = useLibraryState()
  const { borrowBook, returnBook, saveReadingEntry, updateReadingProgress } =
    useLibraryActions()

  const activeLoan = loans.find(
    (loan) =>
      loan.bookId === bookId &&
      (loan.status === 'active' || loan.status === 'overdue')
  )
  const readingEntry = readingEntries.find((entry) => entry.bookId === bookId)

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
                  book.availableCopies > 0 ? 'status-badge status-badge--available' : 'status-badge'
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
              <button
                className="button button--primary"
                type="button"
                onClick={() => borrowBook(book)}
                disabled={book.availableCopies === 0}
              >
                <LibraryBig size={16} aria-hidden="true" />
                <span>
                  {book.availableCopies > 0 ? 'Borrow for 14 days' : 'Join waitlist later'}
                </span>
              </button>
            ) : (
              <button
                className="button button--secondary"
                type="button"
                onClick={() => returnBook(activeLoan.id)}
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
              onClick={() => saveReadingEntry(book, 'wishlist', 0)}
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
              onClick={() =>
                saveReadingEntry(book, 'reading', readingEntry?.progress ?? 12)
              }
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
              onClick={() => saveReadingEntry(book, 'completed', 100)}
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>Completed</span>
            </button>
          </div>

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
              <h3>Reader Flow</h3>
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
              ) : (
                <p className="detail-panel__copy">
                  Borrowing is simulated client-side, but the full flow is already wired through
                  shared state and local persistence.
                </p>
              )}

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
              ) : null}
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
