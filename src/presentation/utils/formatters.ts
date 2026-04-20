export function formatDate(value?: string) {
  if (!value) {
    return 'Not available'
  }

  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatRelativeDueDate(value: string) {
  const differenceInMs = new Date(value).getTime() - Date.now()
  const differenceInDays = Math.ceil(differenceInMs / (1000 * 60 * 60 * 24))

  if (differenceInDays === 0) {
    return 'Due today'
  }

  if (differenceInDays < 0) {
    return `${Math.abs(differenceInDays)} days overdue`
  }

  return `${differenceInDays} days left`
}

export function humanizeSubject(value: string) {
  return value.replaceAll('_', ' ')
}
