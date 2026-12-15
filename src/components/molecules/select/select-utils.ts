import type { SelectOption } from '@/components/molecules/select/types'

export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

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
  const normalizedQuery = normalize(query.trim())
  if (!normalizedQuery) {
    return options
  }
  return options.filter((option) => {
    const label = normalize(optionText(option))
    const value = normalize(option.value)
    if (searchBy === 'label') return label.includes(normalizedQuery)
    if (searchBy === 'value') return value.includes(normalizedQuery)
    return label.includes(normalizedQuery) || value.includes(normalizedQuery)
  })
}

const focusableSelector =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'

export function focusOutside(
  trigger: HTMLButtonElement | null,
  panel: HTMLDivElement | null,
  backwards: boolean,
): void {
  if (!trigger) {
    return
  }
  const focusables = Array.from(
    document.querySelectorAll<HTMLElement>(focusableSelector),
  ).filter(
    (element) =>
      !panel?.contains(element) &&
      element !== panel &&
      element.offsetParent !== null,
  )
  const index = focusables.indexOf(trigger)
  const next = focusables[index + (backwards ? -1 : 1)]
  next?.focus()
}

export function findTypeaheadIndex(
  options: SelectOption[],
  activeIndex: number,
  query: string,
): number {
  const normalized = normalize(query)
  const start = activeIndex >= 0 ? activeIndex + 1 : 0
  for (let step = 0; step < options.length; step += 1) {
    const index = (start + step) % options.length
    const option = options[index]
    if (
      option &&
      !option.disabled &&
      normalize(optionText(option)).startsWith(normalized)
    ) {
      return index
    }
  }
  return -1
}
