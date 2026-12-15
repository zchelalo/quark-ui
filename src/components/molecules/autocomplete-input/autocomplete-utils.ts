import { normalizeSearchText } from '@/lib/search-utils'

export function filterAutocompleteOptions<
  T extends { label: string; value: string },
>(options: T[], query: string, mode: 'local' | 'remote'): T[] {
  const trimmed = query.trim()
  if (mode === 'remote' || trimmed === '') {
    return options
  }
  const normalizedQuery = normalizeSearchText(trimmed)
  return options.filter((option) => {
    const searchable = normalizeSearchText(`${option.label} ${option.value}`)
    return searchable.includes(normalizedQuery)
  })
}
