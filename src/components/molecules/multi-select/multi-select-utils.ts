import type { MultiSelectOption } from '@/components/molecules/multi-select/index'
import { normalizeSearchText } from '@/lib/search-utils'

export function textOf(option: MultiSelectOption): string {
  return (
    option.textValue ??
    (typeof option.label === 'string' ? option.label : option.value)
  )
}

export function filterMultiSelectOptions(
  options: MultiSelectOption[],
  query: string,
  searchMode: 'none' | 'local',
  searchBy: 'label' | 'value' | 'both',
): MultiSelectOption[] {
  const normalizedQuery = normalizeSearchText(query.trim())
  if (searchMode === 'none' || normalizedQuery === '') {
    return options
  }
  return options.filter((option) => {
    const byLabel = normalizeSearchText(textOf(option)).includes(
      normalizedQuery,
    )
    const byValue = normalizeSearchText(option.value).includes(normalizedQuery)
    return searchBy === 'label'
      ? byLabel
      : searchBy === 'value'
        ? byValue
        : byLabel || byValue
  })
}

export function getMultiSelectView(
  options: MultiSelectOption[],
  values: string[],
  query: string,
  searchMode: 'none' | 'local',
  searchBy: 'label' | 'value' | 'both',
) {
  const selected = new Set(values)
  return {
    filtered: filterMultiSelectOptions(options, query, searchMode, searchBy),
    selected,
    selectedOptions: options.filter((option) => selected.has(option.value)),
  }
}

export function getRequiredDescription(
  ariaDescribedBy: string | undefined,
  requiredHintId: string,
  isRequired: boolean,
): string | undefined {
  return (
    [ariaDescribedBy, isRequired ? requiredHintId : undefined]
      .filter(Boolean)
      .join(' ') || undefined
  )
}
