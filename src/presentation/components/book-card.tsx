import { Heart, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Book } from '@/domain/models/library'

interface BookCardProps {
  book: Book
  variant?: 'grid' | 'list' | 'compact'
}

export function BookCard({ book, variant = 'grid' }: BookCardProps) {
  const primarySubject = book.subjects[0] ?? 'General collection'
  const ratingLabel = book.ratingsAverage?.toFixed(1) ?? '4.4'
  const availabilityLabel =
    book.availableCopies > 0 ? `${book.availableCopies} available` : 'Unavailable'

  if (variant === 'list') {
    return (
      <Link className="book-row" to={`/book/${book.id}`}>
        <div className="book-row__cover">
          <img src={book.coverUrl} alt={`Cover for ${book.title}`} loading="lazy" />
        </div>

        <div className="book-row__body">
          <div>
            <h3>{book.title}</h3>
            <p className="book-row__author">{book.author}</p>
            <div className="book-row__tags">
              <span className="book-row__tag">{primarySubject}</span>
              <span>{book.publishedYear ?? 'Year unknown'}</span>
            </div>
          </div>

          <div className="book-row__footer">
            <span className="book-row__rating">
              <Star size={14} aria-hidden="true" />
              {ratingLabel}
              <small>
                ({(book.ratingsCount ?? 0).toLocaleString()})
              </small>
            </span>
            <div>
              <span
                className={
                  book.availableCopies > 0
                    ? 'status-badge status-badge--available'
                    : 'status-badge'
                }
              >
                {availabilityLabel}
              </span>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  if (variant === 'compact') {
    return (
      <Link className="book-compact" to={`/book/${book.id}`}>
        <div className="book-compact__cover">
          <img src={book.coverUrl} alt={`Cover for ${book.title}`} loading="lazy" />
        </div>
        <div className="book-compact__copy">
          <h3>{book.title}</h3>
          <p>{book.author}</p>
        </div>
      </Link>
    )
  }

  return (
    <Link className="book-card" to={`/book/${book.id}`}>
      <div className="book-card__cover">
        <img src={book.coverUrl} alt={`Cover for ${book.title}`} loading="lazy" />
        {book.availableCopies === 0 ? (
          <div className="book-card__overlay">
            <span className="book-card__overlay-chip">Unavailable</span>
          </div>
        ) : null}

        <button
          className="book-card__wishlist"
          type="button"
          aria-label={`Save ${book.title} for later`}
          onClick={(event) => event.preventDefault()}
        >
          <Heart size={14} aria-hidden="true" />
        </button>
      </div>

      <div className="book-card__body">
        <h3>{book.title}</h3>
        <p className="book-card__author">{book.author}</p>

        <div className="book-card__footer">
          <span className="book-card__metric">
            <Star size={14} aria-hidden="true" />
            {ratingLabel}
          </span>
          <span className="book-card__year">{book.publishedYear ?? 'Unknown'}</span>
        </div>
      </div>
    </Link>
  )
}
