export function defaultMultiSelectRemoveLabel(optionLabel: string): string {
  return `Quitar ${optionLabel}`
}

export function defaultMultiSelectSelectedLabel(count: number): string {
  return count === 1 ? '1 seleccionado' : `${count} seleccionados`
}

export function getSummary(
  count: number,
  selectedLabel: (count: number) => string,
  placeholder: string,
): string {
  return count > 0 ? selectedLabel(count) : placeholder
}
