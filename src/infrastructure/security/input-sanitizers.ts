const CONTROL_CHARACTERS_REGEX = new RegExp(String.raw`[\x00-\x1F\x7F]`, 'g')
const MULTIPLE_WHITESPACE_REGEX = /\s+/g
const SEARCH_QUERY_MAX_LENGTH = 80
const BOOK_ID_REGEX = /^[A-Za-z0-9_-]+$/
const SUBJECT_VALUE_REGEX = /^[a-z0-9_ -]+$/

function normalizeInput(value: string) {
  return value.normalize('NFKC').replace(CONTROL_CHARACTERS_REGEX, ' ')
}

export function sanitizeSearchDraft(value: string) {
  return normalizeInput(value).replace(MULTIPLE_WHITESPACE_REGEX, ' ').slice(0, SEARCH_QUERY_MAX_LENGTH)
}

export function sanitizeSearchQuery(value: string) {
  return sanitizeSearchDraft(value).trim()
}

export function sanitizeBookId(value?: string) {
  if (!value) {
    return ''
  }

  const normalizedValue = normalizeInput(value).trim()
  return BOOK_ID_REGEX.test(normalizedValue) ? normalizedValue : ''
}

export function sanitizeSubjectValue(value?: string) {
  if (!value) {
    return 'all'
  }

  const normalizedValue = normalizeInput(value).trim().toLowerCase()

  if (!normalizedValue || normalizedValue === 'all') {
    return 'all'
  }

  if (!SUBJECT_VALUE_REGEX.test(normalizedValue)) {
    return 'all'
  }

  return normalizedValue.replace(MULTIPLE_WHITESPACE_REGEX, '_')
}
