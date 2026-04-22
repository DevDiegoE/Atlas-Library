import { Search, X } from 'lucide-react'
import type { FormEvent } from 'react'
import {
  sanitizeSearchDraft,
  sanitizeSearchQuery,
} from '@/infrastructure/security/input-sanitizers'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  onSubmit?: (value: string) => void
  placeholder?: string
  size?: 'hero' | 'inline'
  showSubmitButton?: boolean
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search titles, authors, or topics...',
  size = 'inline',
  showSubmitButton = false,
}: SearchBarProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit?.(sanitizeSearchQuery(value))
  }

  return (
    <form
      className={size === 'hero' ? 'search-bar search-bar--hero' : 'search-bar'}
      onSubmit={handleSubmit}
      role="search"
    >
      <div className="search-bar__field">
        <Search className="search-bar__icon" size={18} aria-hidden="true" />
        <input
          className="search-bar__input"
          type="text"
          role="searchbox"
          value={value}
          onChange={(event) => onChange(sanitizeSearchDraft(event.target.value))}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          spellCheck={false}
        />
        {value ? (
          <button
            className="search-bar__clear"
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
          >
            <X size={18} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {showSubmitButton ? (
        <button className="button button--primary search-bar__button" type="submit">
          <span>Search</span>
        </button>
      ) : null}
    </form>
  )
}
