import { renderHook, waitFor } from '@testing-library/react'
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
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('loads and exposes sorted books', async () => {
    vi.mocked(searchOpenLibraryBooks).mockResolvedValue([mockBook])

    const { result } = renderHook(() =>
      useBooks({ query: 'atlas', subject: 'fiction', sortBy: 'relevance' })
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
  })

  it('returns an error when the request fails', async () => {
    vi.mocked(searchOpenLibraryBooks).mockRejectedValue(new Error('Network failed'))

    const { result } = renderHook(() =>
      useBooks({ query: 'atlas', subject: 'fiction', sortBy: 'relevance' })
    )

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.books).toEqual([])
    expect(result.current.error).toBe('Network failed')
  })
})
