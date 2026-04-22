import type { PropsWithChildren } from 'react'
import { renderHook, waitFor } from '@testing-library/react'
import {
  LibraryDispatchContext,
  LibraryStateContext,
} from '@/application/context/library-contexts'
import { initialLibraryState } from '@/application/reducer/library-reducer'
import { useBooks } from '@/hooks/use-books'
import type { Book } from '@/domain/models/library'
import {
  searchOpenLibraryBooks,
  sortBooks,
} from '@/infrastructure/api/open-library-api'

vi.mock('@/infrastructure/api/open-library-api', () => ({
  searchOpenLibraryBooks: vi.fn(),
  sortBooks: vi.fn((books: Book[]) => books),
}))

const mockBook: Book = {
  id: 'OL45883W',
  workKey: '/works/OL45883W',
  title: 'Atlas of Reading',
  author: 'Ada Lovelace',
  authors: ['Ada Lovelace'],
  coverUrl: 'https://covers.openlibrary.org/b/id/123-L.jpg',
  description: 'A book about reading.',
  subjects: ['fiction'],
  languages: ['ENG'],
  publishers: ['Atlas Press'],
  availability: 'available',
  availableCopies: 2,
  totalCopies: 4,
}

describe('useBooks', () => {
  function wrapper({ children }: PropsWithChildren) {
    return (
      <LibraryStateContext.Provider value={initialLibraryState}>
        <LibraryDispatchContext.Provider value={vi.fn()}>
          {children}
        </LibraryDispatchContext.Provider>
      </LibraryStateContext.Provider>
    )
  }

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('loads and exposes sorted books', async () => {
    vi.mocked(searchOpenLibraryBooks).mockResolvedValue({
      books: [mockBook],
      totalBooks: 1,
      page: 1,
      pageSize: 24,
      hasPreviousPage: false,
      hasNextPage: false,
      isTotalExact: true,
    })

    const { result } = renderHook(() =>
      useBooks({ query: 'atlas', subject: 'fiction', sortBy: 'relevance' }),
      { wrapper }
    )

    expect(result.current.isLoading).toBe(true)

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(searchOpenLibraryBooks).toHaveBeenCalledWith(
      expect.objectContaining({
        query: 'atlas',
        subject: 'fiction',
      })
    )
    expect(sortBooks).toHaveBeenCalledWith([mockBook], 'relevance')
    expect(result.current.books).toEqual([mockBook])
    expect(result.current.error).toBe('')
    expect(result.current.totalBooks).toBe(1)
    expect(result.current.isTotalExact).toBe(true)
  })

  it('returns an error when the request fails', async () => {
    vi.mocked(searchOpenLibraryBooks).mockRejectedValue(new Error('Network failed'))

    const { result } = renderHook(() =>
      useBooks({ query: 'atlas', subject: 'fiction', sortBy: 'relevance' }),
      { wrapper }
    )

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.books).toEqual([])
    expect(result.current.error).toBe('Network failed')
    expect(result.current.totalBooks).toBe(0)
    expect(result.current.isTotalExact).toBe(true)
  })

  it('skips the request when disabled', async () => {
    const { result } = renderHook(() =>
      useBooks({ query: 'at', subject: 'fiction', sortBy: 'relevance', enabled: false }),
      { wrapper }
    )

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(searchOpenLibraryBooks).not.toHaveBeenCalled()
    expect(result.current.books).toEqual([])
    expect(result.current.error).toBe('')
  })
})
