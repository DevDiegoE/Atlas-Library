import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchBar } from '@/presentation/components/search-bar'

interface ControlledSearchBarProps {
  onSubmit?: (value: string) => void
}

function ControlledSearchBar({ onSubmit }: ControlledSearchBarProps) {
  const [value, setValue] = useState('')

  return <SearchBar value={value} onChange={setValue} onSubmit={onSubmit} />
}

describe('SearchBar', () => {
  it('submits a normalized query and clears the current value', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(<ControlledSearchBar onSubmit={onSubmit} />)

    const input = screen.getByRole('searchbox', {
      name: /search titles, authors, or topics/i,
    })

    await user.type(input, ' Atlas  Library ')
    await user.keyboard('{Enter}')

    expect(onSubmit).toHaveBeenCalledWith('Atlas Library')

    const clearButton = screen.getByRole('button', { name: /clear search/i })
    await user.click(clearButton)

    expect(input).toHaveValue('')
  })
})
