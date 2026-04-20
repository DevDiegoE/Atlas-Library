import {
  sanitizeBookId,
  sanitizeSearchDraft,
  sanitizeSearchQuery,
  sanitizeSubjectValue,
} from '@/infrastructure/security/input-sanitizers'

describe('input sanitizers', () => {
  it('normalizes search text and removes control characters', () => {
    expect(sanitizeSearchDraft('  Atlas\u0000\tLibrary   ')).toBe(' Atlas Library ')
    expect(sanitizeSearchQuery('  Atlas\u0000\tLibrary   ')).toBe('Atlas Library')
  })

  it('accepts only safe book identifiers', () => {
    expect(sanitizeBookId('OL45883W')).toBe('OL45883W')
    expect(sanitizeBookId('../unsafe')).toBe('')
  })

  it('normalizes subject values for URLs', () => {
    expect(sanitizeSubjectValue('Computer Science')).toBe('computer_science')
    expect(sanitizeSubjectValue('DROP TABLE')).toBe('drop_table')
    expect(sanitizeSubjectValue('<script>')).toBe('all')
  })
})
