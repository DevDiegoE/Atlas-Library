import { Clock, Heart, Sparkles, Trash2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useLibraryState } from '@/application/context/use-library-context'
import { useLibraryActions } from '@/hooks/use-library-actions'
import { EmptyState } from '@/presentation/components/empty-state'
import { formatDate } from '@/presentation/utils/formatters'

type ReadingTab = 'reading' | 'completed' | 'wishlist'

function getReadingTab(value: string | null): ReadingTab {
  if (value === 'completed' || value === 'wishlist') {
    return value
  }

  return 'reading'
}

export function ReadingTrackerPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = getReadingTab(searchParams.get('tab'))
  const { readingEntries } = useLibraryState()
  const { removeReadingEntry, saveReadingEntry, updateReadingProgress } =
    useLibraryActions()

  const readingBooks = readingEntries.filter((entry) => entry.status === 'reading')
  const completedBooks = readingEntries.filter((entry) => entry.status === 'completed')
  const wishlistBooks = readingEntries.filter((entry) => entry.status === 'wishlist')

  const tabs: Array<{ id: ReadingTab; label: string; count: number }> = [
    { id: 'reading', label: 'Reading now', count: readingBooks.length },
    { id: 'completed', label: 'Completed', count: completedBooks.length },
    { id: 'wishlist', label: 'Wishlist', count: wishlistBooks.length },
  ]

  const currentEntries =
    activeTab === 'reading'
      ? readingBooks
      : activeTab === 'completed'
        ? completedBooks
        : wishlistBooks
  const activeTabId = `tracker-tab-${activeTab}`
  const panelId = 'reading-tracker-panel'

  function setTab(tab: ReadingTab) {
    const nextParams = new URLSearchParams(searchParams)

    if (tab === 'reading') {
      nextParams.delete('tab')
    } else {
      nextParams.set('tab', tab)
    }

    setSearchParams(nextParams, { replace: true })
  }

  return (
    <div className="page page--tracker">
      <section className="page-header-bar">
        <div className="container page-header-bar__inner">
          <h1>Reading Tracker</h1>
          <p>Track your reading progress and manage your book lists</p>
        </div>
      </section>

      <section className="content-section content-section--compact">
        <div className="container">
          <div className="stats-cards">
            <article className="stats-card">
              <span className="stats-card__icon stats-card__icon--accent">
                <Clock size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{readingBooks.length}</strong>
                <p>Currently Reading</p>
              </div>
            </article>
            <article className="stats-card">
              <span className="stats-card__icon">
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{completedBooks.length}</strong>
                <p>Books Completed</p>
              </div>
            </article>
            <article className="stats-card">
              <span className="stats-card__icon stats-card__icon--danger">
                <Heart size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>{wishlistBooks.length}</strong>
                <p>On Wishlist</p>
              </div>
            </article>
          </div>

          <div
            className="tabs tabs--underline tabs--scroll"
            role="tablist"
            aria-label="Reading tracker sections"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                id={`tracker-tab-${tab.id}`}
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
            {currentEntries.length === 0 ? (
              <EmptyState
                icon={<Heart size={28} aria-hidden="true" />}
                title="Your reading tracker is still empty here."
                description="Add books from the details page and they will start showing up in this shared state view."
                actionLabel="Explore the catalog"
                actionTo="/catalog"
              />
            ) : (
              <div className="record-list">
                {currentEntries.map((entry) => {
                  const trackerBook = {
                    ...entry.book,
                    workKey: `/works/${entry.book.id}`,
                    authors: [entry.book.author],
                    description: 'Saved from the reading tracker.',
                    languages: [],
                    publishers: [],
                    availability: 'available' as const,
                    availableCopies: 1,
                    totalCopies: 1,
                  }

                  return (
                    <article key={entry.id} className="record-row record-row--tracker">
                      <div className="record-row__cover">
                        <img src={entry.book.coverUrl} alt={`Cover for ${entry.book.title}`} />
                      </div>

                      <div className="record-row__body">
                        <div className="record-row__header">
                          <div>
                            <h3>{entry.book.title}</h3>
                            <p className="record-row__author">{entry.book.author}</p>
                          </div>

                          <span className="status-badge status-badge--reading">
                            {entry.status}
                          </span>
                        </div>

                        <div className="record-row__meta">
                          <span>Added {formatDate(entry.addedAt)}</span>
                          {entry.startedAt ? (
                            <span>Started {formatDate(entry.startedAt)}</span>
                          ) : null}
                          {entry.completedAt ? (
                            <span>Finished {formatDate(entry.completedAt)}</span>
                          ) : null}
                        </div>

                        {entry.status === 'reading' ? (
                          <div className="tracker-card">
                            <div className="tracker-card__top">
                              <strong>Progress</strong>
                              <span>{entry.progress}%</span>
                            </div>
                            <input
                              className="progress-slider"
                              type="range"
                              min="0"
                              max="100"
                              value={entry.progress}
                              aria-label={`Reading progress for ${entry.book.title}`}
                              onChange={(event) =>
                                updateReadingProgress(entry.id, Number(event.target.value))
                              }
                            />
                          </div>
                        ) : null}

                        <div className="chip-actions">
                          <button
                            type="button"
                            className={
                              entry.status === 'wishlist'
                                ? 'button button--chip button--chip-active'
                                : 'button button--chip'
                            }
                            onClick={() => saveReadingEntry(trackerBook, 'wishlist', 0)}
                            aria-pressed={entry.status === 'wishlist'}
                          >
                            Wishlist
                          </button>
                          <button
                            type="button"
                            className={
                              entry.status === 'reading'
                                ? 'button button--chip button--chip-active'
                                : 'button button--chip'
                            }
                            onClick={() =>
                              saveReadingEntry(trackerBook, 'reading', entry.progress || 15)
                            }
                            aria-pressed={entry.status === 'reading'}
                          >
                            Reading
                          </button>
                          <button
                            type="button"
                            className={
                              entry.status === 'completed'
                                ? 'button button--chip button--chip-active'
                                : 'button button--chip'
                            }
                            onClick={() => saveReadingEntry(trackerBook, 'completed', 100)}
                            aria-pressed={entry.status === 'completed'}
                          >
                            Completed
                          </button>
                          <button
                            type="button"
                            className="button button--chip button--chip-danger"
                            onClick={() => removeReadingEntry(entry.id)}
                            aria-label={`Remove ${entry.book.title} from your reading tracker`}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
