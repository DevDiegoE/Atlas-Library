import {
  ArrowRight,
  BookOpen,
  Brain,
  Castle,
  Clock3,
  Heart,
  LibraryBig,
  Skull,
  Sparkles,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLibraryState } from '@/application/context/use-library-context'
import { useFeaturedShelves } from '@/hooks/use-featured-shelves'
import { useLoans } from '@/hooks/use-loans'
import { homeSubjectLinks } from '@/infrastructure/catalog/catalog-config'
import { sanitizeSearchQuery } from '@/infrastructure/security/input-sanitizers'
import { BookCard } from '@/presentation/components/book-card'
import { SearchBar } from '@/presentation/components/search-bar'

const showcaseIcons = [BookOpen, Heart, Sparkles, Skull, Brain, Castle] as const

export function HomePage() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { shelves, isLoading, error } = useFeaturedShelves()
  const { activeLoans, overdueLoans, returnedLoans } = useLoans()
  const { readingEntries } = useLibraryState()

  const homeStats = useMemo(
    () => [
      {
        label: 'Active loans',
        value: activeLoans.length,
        to: '/my-library',
        icon: <LibraryBig size={18} aria-hidden="true" />,
      },
      {
        label: 'Overdue',
        value: overdueLoans.length,
        to: '/my-library?tab=overdue',
        icon: <Clock3 size={18} aria-hidden="true" />,
      },
      {
        label: 'Reading now',
        value: readingEntries.filter((entry) => entry.status === 'reading').length,
        to: '/reading-tracker?tab=reading',
        icon: <BookOpen size={18} aria-hidden="true" />,
      },
      {
        label: 'Completed',
        value: returnedLoans.length,
        to: '/reading-tracker?tab=completed',
        icon: <Sparkles size={18} aria-hidden="true" />,
      },
    ],
    [activeLoans.length, overdueLoans.length, readingEntries, returnedLoans.length]
  )

  const featuredBooks = useMemo(() => {
    const seen = new Set<string>()

    return shelves
      .flatMap((shelf) => shelf.books)
      .filter((book) => {
        if (seen.has(book.id)) {
          return false
        }

        seen.add(book.id)
        return true
      })
      .sort((left, right) => (right.ratingsAverage ?? 0) - (left.ratingsAverage ?? 0))
      .slice(0, 4)
  }, [shelves])

  function handleSearch(value: string) {
    const trimmedValue = sanitizeSearchQuery(value)
    navigate(trimmedValue ? `/catalog?q=${encodeURIComponent(trimmedValue)}` : '/catalog')
  }

  return (
    <div className="page page--home">
      <section className="hero-section">
        <div className="hero-section__decor" aria-hidden="true" />
        <div className="hero-section__decor hero-section__decor--secondary" aria-hidden="true" />

        <div className="container hero-section__inner">
          <div className="hero-section__badge">
            <BookOpen size={16} aria-hidden="true" />
            <span>University Library System</span>
          </div>

          <h2 className="hero-section__title">
            Discover Your Next
            <span>Great Read</span>
          </h2>

          <p className="hero-section__subtitle">
            Explore our curated collection of over 50,000 books. From timeless classics to
            contemporary works, find the perfect book for your academic journey.
          </p>

          <div className="hero-section__search">
            <SearchBar
              value={query}
              onChange={setQuery}
              onSubmit={handleSearch}
              placeholder="Search by title, author, or genre..."
              size="hero"
            />
          </div>

          <div className="hero-section__actions">
            <Link className="cta-button cta-button--primary" to="/catalog">
              Browse Catalog
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link className="cta-button cta-button--secondary" to="/my-library">
              My Library
            </Link>
          </div>

          <div className="hero-section__stats">
            <article className="metric-card">
              <BookOpen size={22} aria-hidden="true" />
              <strong>50,000+</strong>
              <span>Books Available</span>
            </article>
            <article className="metric-card metric-card--accent">
              <LibraryBig size={22} aria-hidden="true" />
              <strong>12,500</strong>
              <span>Active Readers</span>
            </article>
            <article className="metric-card metric-card--brass">
              <Clock3 size={22} aria-hidden="true" />
              <strong>24/7</strong>
              <span>Digital Access</span>
            </article>
          </div>
        </div>
      </section>

      <section className="quick-stats-strip">
        <div className="container quick-stats-strip__inner">
          {homeStats.map((stat) => (
            <Link key={stat.label} className="quick-stat" to={stat.to}>
              <span className="quick-stat__icon">{stat.icon}</span>
              <div>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="content-section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Featured Books</h2>
              <p>Highly rated selections from our collection</p>
            </div>
            <Link className="section-link" to="/catalog?sort=rating">
              <span>View all</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {error ? (
            <p className="feedback-message feedback-message--error" role="alert">
              {error}
            </p>
          ) : null}

          {isLoading ? (
            <div className="book-grid book-grid--featured" aria-busy="true" aria-live="polite">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="book-card book-card--loading" />
              ))}
            </div>
          ) : null}

          {!isLoading ? (
            <div className="book-grid book-grid--featured">
              {featuredBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="content-section content-section--muted">
        <div className="container">
          <div className="section-header section-header--centered">
            <div>
              <h2>Browse by Genre</h2>
              <p>
                Explore our carefully organized collection across diverse literary categories
              </p>
            </div>
          </div>

          <div className="genre-grid">
            {homeSubjectLinks.map((subject, index) => {
              const Icon = showcaseIcons[index % showcaseIcons.length]

              return (
                <Link
                  key={subject.label}
                  className="genre-card"
                  to={subject.href}
                >
                  <span className={`genre-card__icon genre-card__icon--${subject.tone}`}>
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h3>{subject.label}</h3>
                  <p>{subject.blurb}</p>
                  <small>{subject.count}</small>
                </Link>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
