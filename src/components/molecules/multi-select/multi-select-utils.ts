import type { MultiSelectOption } from '@/components/molecules/multi-select/index'

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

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
  const normalizedQuery = normalize(query.trim())
  if (searchMode === 'none' || normalizedQuery === '') {
    return options
  }
  return options.filter((option) => {
    const byLabel = normalize(textOf(option)).includes(normalizedQuery)
    const byValue = normalize(option.value).includes(normalizedQuery)
    return searchBy === 'label'
      ? byLabel
      : searchBy === 'value'
        ? byValue
        : byLabel || byValue
  })
}
