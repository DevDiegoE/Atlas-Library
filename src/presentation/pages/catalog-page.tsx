import { Grid2x2, LayoutList, SlidersHorizontal, X } from 'lucide-react'
import { useDeferredValue } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { CatalogSortOption, CatalogViewMode } from '@/domain/models/library'
import { useBooks } from '@/hooks/use-books'
import { catalogSubjects } from '@/infrastructure/catalog/catalog-config'
import {
  sanitizeSearchQuery,
  sanitizeSubjectValue,
} from '@/infrastructure/security/input-sanitizers'
import { BookCard } from '@/presentation/components/book-card'
import { EmptyState } from '@/presentation/components/empty-state'
import { SearchBar } from '@/presentation/components/search-bar'
import { humanizeSubject } from '@/presentation/utils/formatters'

const sortOptions: Array<{ value: CatalogSortOption; label: string }> = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'title', label: 'Title A-Z' },
  { value: 'author', label: 'Author A-Z' },
  { value: 'year', label: 'Newest first' },
  { value: 'popularity', label: 'Most popular' },
]

function normalizeViewMode(value: string | null): CatalogViewMode {
  return value === 'list' ? 'list' : 'grid'
}

function normalizeSort(value: string | null): CatalogSortOption {
  switch (value) {
    case 'title':
    case 'author':
    case 'year':
    case 'popularity':
    case 'rating':
      return value
    default:
      return 'relevance'
  }
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = sanitizeSearchQuery(searchParams.get('q') ?? '')
  const selectedSubject = sanitizeSubjectValue(searchParams.get('subject') ?? 'all')
  const sortBy = normalizeSort(searchParams.get('sort'))
  const viewMode = normalizeViewMode(searchParams.get('view'))
  const deferredQuery = useDeferredValue(query)

  const { books, isLoading, error } = useBooks({
    query: deferredQuery,
    subject: selectedSubject,
    sortBy,
  })

  function updateParam(name: string, value?: string, fallbackValue?: string) {
    const nextParams = new URLSearchParams(searchParams)
    const normalizedValue =
      name === 'q'
        ? sanitizeSearchQuery(value ?? '')
        : name === 'subject'
          ? sanitizeSubjectValue(value)
          : value

    if (!normalizedValue || normalizedValue === fallbackValue) {
      nextParams.delete(name)
    } else {
      nextParams.set(name, normalizedValue)
    }

    setSearchParams(nextParams, { replace: true })
  }

  function clearFilters() {
    setSearchParams({})
  }

  return (
    <div className="page page--catalog">
      <section className="page-header-bar">
        <div className="container page-header-bar__inner">
          <h1>Book Catalog</h1>
          <p>Explore our live collection through the Open Library catalog</p>
        </div>
      </section>

      <section className="content-section content-section--compact">
        <div className="container catalog-layout">
          <aside className="catalog-sidebar">
            <div className="catalog-sidebar__panel">
              <label className="field-label">Search</label>
              <SearchBar
                value={query}
                onChange={(value) => updateParam('q', value, '')}
                placeholder="Search..."
              />
            </div>

            <div className="catalog-sidebar__panel">
              <div className="catalog-sidebar__heading">
                <label className="field-label">Genre</label>
                <SlidersHorizontal size={16} aria-hidden="true" />
              </div>

              <div className="subject-filter-list">
                {catalogSubjects.map((subject) => (
                  <button
                    key={subject.value}
                    type="button"
                    className={
                      selectedSubject === subject.value
                        ? 'subject-filter subject-filter--active'
                        : 'subject-filter'
                    }
                    onClick={() => updateParam('subject', subject.value, 'all')}
                  >
                    {subject.label}
                  </button>
                ))}
              </div>

              {(query || selectedSubject !== 'all' || sortBy !== 'relevance') ? (
                <button className="reset-link" type="button" onClick={clearFilters}>
                  <X size={14} aria-hidden="true" />
                  <span>Clear filters</span>
                </button>
              ) : null}
            </div>
          </aside>

          <div className="catalog-content">
            <div className="catalog-toolbar">
              <div>
                <p className="catalog-toolbar__label">
                  {books.length} {books.length === 1 ? 'book' : 'books'} found
                </p>
                <p className="catalog-toolbar__subtle">
                  {selectedSubject !== 'all'
                    ? `Filtered by ${humanizeSubject(selectedSubject)}`
                    : 'Browse the full shelf'}
                </p>
              </div>

              <div className="catalog-toolbar__controls">
                <label className="field-select">
                  <span className="sr-only">Sort books</span>
                  <select
                    value={sortBy}
                    onChange={(event) => updateParam('sort', event.target.value, 'relevance')}
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="view-toggle" role="group" aria-label="Choose results view">
                  <button
                    type="button"
                    className={
                      viewMode === 'grid'
                        ? 'view-toggle__button view-toggle__button--active'
                        : 'view-toggle__button'
                    }
                    onClick={() => updateParam('view', 'grid', 'grid')}
                    aria-label="Show results in grid view"
                    aria-pressed={viewMode === 'grid'}
                  >
                    <Grid2x2 size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={
                      viewMode === 'list'
                        ? 'view-toggle__button view-toggle__button--active'
                        : 'view-toggle__button'
                    }
                    onClick={() => updateParam('view', 'list', 'grid')}
                    aria-label="Show results in list view"
                    aria-pressed={viewMode === 'list'}
                  >
                    <LayoutList size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {error ? (
              <p className="feedback-message feedback-message--error" role="alert">
                {error}
              </p>
            ) : null}

            {isLoading ? (
              <div
                className={viewMode === 'grid' ? 'book-grid' : 'book-list'}
                aria-busy="true"
                aria-live="polite"
              >
                {Array.from({ length: viewMode === 'grid' ? 8 : 4 }).map((_, index) => (
                  <div
                    key={index}
                    className={
                      viewMode === 'grid'
                        ? 'book-card book-card--loading'
                        : 'book-row book-row--loading'
                    }
                  />
                ))}
              </div>
            ) : null}

            {!isLoading && !error && books.length === 0 ? (
              <EmptyState
                title="No books found"
                description="Try adjusting your search or filters"
                actionLabel="Clear all filters"
                actionTo="/catalog"
              />
            ) : null}

            {!isLoading && books.length > 0 ? (
              <div className={viewMode === 'grid' ? 'book-grid' : 'book-list'}>
                {books.map((book) => (
                  <BookCard key={book.id} book={book} variant={viewMode} />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  )
}
