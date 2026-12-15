import type { SelectOption } from '@/components/molecules/select/types'
import { normalizeSearchText } from '@/lib/search-utils'

export function optionText(option: SelectOption): string {
  if (option.textValue) {
    return option.textValue
  }
  return typeof option.label === 'string' ? option.label : option.value
}

export function filterOptions(
  options: SelectOption[],
  query: string,
  searchBy: 'label' | 'value' | 'both',
): SelectOption[] {
  const normalizedQuery = normalizeSearchText(query.trim())
  if (!normalizedQuery) {
    return options
  }
  return options.filter((option) => {
    const label = normalizeSearchText(optionText(option))
    const value = normalizeSearchText(option.value)
    if (searchBy === 'label') return label.includes(normalizedQuery)
    if (searchBy === 'value') return value.includes(normalizedQuery)
    return label.includes(normalizedQuery) || value.includes(normalizedQuery)
  })
}

export function findTypeaheadIndex(
  options: SelectOption[],
  activeIndex: number,
  query: string,
): number {
  const normalized = normalizeSearchText(query)
  const start = activeIndex >= 0 ? activeIndex + 1 : 0
  for (let step = 0; step < options.length; step += 1) {
    const index = (start + step) % options.length
    const option = options[index]
    if (
      option &&
      !option.disabled &&
      normalizeSearchText(optionText(option)).startsWith(normalized)
    ) {
      return index
    }
  }
  return -1
}

export function findEnabledOptionIndex(
  options: SelectOption[],
  fromEnd: boolean,
): number {
  if (fromEnd) {
    for (let index = options.length - 1; index >= 0; index -= 1) {
      if (options[index] && !options[index].disabled) {
        return index
      }
    }
    return -1
  }
  return options.findIndex((option) => !option.disabled)
}
