import { Grid2x2, LayoutList, SlidersHorizontal, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import type { CatalogSortOption, CatalogViewMode } from '@/domain/models/library'
import { useBooks } from '@/hooks/use-books'
import { catalogSubjects } from '@/infrastructure/catalog/catalog-config'
import {
  sanitizeSearchDraft,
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

function normalizePage(value: string | null) {
  const parsedPage = Number.parseInt(value ?? '1', 10)

  if (Number.isNaN(parsedPage) || parsedPage < 1) {
    return 1
  }

  return parsedPage
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = sanitizeSearchDraft(searchParams.get('q') ?? '')
  const submittedQuery = sanitizeSearchQuery(query)
  const isShortQuery = submittedQuery.length > 0 && submittedQuery.length < 3
  const selectedSubject = sanitizeSubjectValue(searchParams.get('subject') ?? 'all')
  const sortBy = normalizeSort(searchParams.get('sort'))
  const viewMode = normalizeViewMode(searchParams.get('view'))
  const currentPage = normalizePage(searchParams.get('page'))

  const {
    books,
    totalBooks,
    pageSize,
    hasPreviousPage,
    hasNextPage,
    isTotalExact,
    isLoading,
    error,
  } = useBooks({
    query: submittedQuery,
    page: currentPage,
    subject: selectedSubject,
    sortBy,
    enabled: !isShortQuery,
  })

  function updateParam(
    name: string,
    value?: string,
    fallbackValue?: string,
    options?: { resetPage?: boolean; replace?: boolean }
  ) {
    const nextParams = new URLSearchParams(searchParams)
    const normalizedValue =
      name === 'q'
        ? sanitizeSearchDraft(value ?? '')
        : name === 'subject'
          ? sanitizeSubjectValue(value)
          : value
    const shouldClearQuery =
      name === 'q' && !sanitizeSearchQuery(normalizedValue ?? '')

    if (!normalizedValue || normalizedValue === fallbackValue || shouldClearQuery) {
      nextParams.delete(name)
    } else {
      nextParams.set(name, normalizedValue)
    }

    if (options?.resetPage) {
      nextParams.delete('page')
    }

    setSearchParams(nextParams, { replace: options?.replace ?? true })
  }

  function clearFilters() {
    setSearchParams({})
  }

  function handleSearchSubmit(value: string) {
    const nextParams = new URLSearchParams(searchParams)
    const normalizedValue = sanitizeSearchQuery(value)

    if (normalizedValue) {
      nextParams.set('q', normalizedValue)
    } else {
      nextParams.delete('q')
    }

    nextParams.delete('page')
    setSearchParams(nextParams, { replace: true })
  }

  function handlePageChange(nextPage: number) {
    const nextParams = new URLSearchParams(searchParams)

    if (nextPage <= 1) {
      nextParams.delete('page')
    } else {
      nextParams.set('page', String(nextPage))
    }

    setSearchParams(nextParams)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const totalPages = isTotalExact ? Math.max(1, Math.ceil(totalBooks / pageSize)) : null
  const firstResultIndex = totalBooks === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const lastResultIndex = totalBooks === 0 ? 0 : firstResultIndex + books.length - 1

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
                onChange={(value) =>
                  updateParam('q', value, '', {
                    resetPage: true,
                  })
                }
                onSubmit={handleSearchSubmit}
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
                    onClick={() =>
                      updateParam('subject', subject.value, 'all', {
                        resetPage: true,
                      })
                    }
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
                  {isTotalExact
                    ? `${totalBooks} ${totalBooks === 1 ? 'book' : 'books'} found`
                    : `${books.length} matching ${books.length === 1 ? 'book' : 'books'} on this page`}
                </p>
                <p className="catalog-toolbar__subtle">
                  {isShortQuery
                    ? 'Add at least 3 characters to search the catalog'
                    : books.length > 0
                      ? isTotalExact
                        ? `Showing ${firstResultIndex}-${lastResultIndex} of ${totalBooks}`
                        : `Showing ${firstResultIndex}-${lastResultIndex} for ${humanizeSubject(selectedSubject)}`
                      : selectedSubject !== 'all'
                      ? `Filtered by ${humanizeSubject(selectedSubject)}`
                      : 'Browse the full shelf'}
                </p>
              </div>

              <div className="catalog-toolbar__controls">
                <label className="field-select">
                  <span className="sr-only">Sort books</span>
                  <select
                    value={sortBy}
                    onChange={(event) =>
                      updateParam('sort', event.target.value, 'relevance', {
                        resetPage: true,
                      })
                    }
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

            {isShortQuery ? (
              <p className="feedback-message feedback-message--info" role="status">
                Search terms must contain at least 3 characters.
              </p>
            ) : null}

            {error ? (
              <p className="feedback-message feedback-message--error" role="alert">
                {error}
              </p>
            ) : null}

            {!isShortQuery && isLoading ? (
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

            {!isShortQuery && !isLoading && !error && books.length === 0 ? (
              <EmptyState
                title="No books found"
                description="Try adjusting your search or filters"
                actionLabel="Clear all filters"
                actionTo="/catalog"
              />
            ) : null}

            {!isShortQuery && !isLoading && books.length > 0 ? (
              <>
                <div className={viewMode === 'grid' ? 'book-grid' : 'book-list'}>
                  {books.map((book) => (
                    <BookCard key={book.id} book={book} variant={viewMode} />
                  ))}
                </div>

                <nav className="pagination" aria-label="Catalog pagination">
                  <button
                    className="button button--secondary button--small"
                    type="button"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={!hasPreviousPage}
                  >
                    Previous
                  </button>

                  <p className="pagination__summary">
                    {totalPages ? `Page ${currentPage} of ${totalPages}` : `Page ${currentPage}`}
                  </p>

                  <button
                    className="button button--secondary button--small"
                    type="button"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={!hasNextPage}
                  >
                    Next
                  </button>
                </nav>
              </>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  )
}
