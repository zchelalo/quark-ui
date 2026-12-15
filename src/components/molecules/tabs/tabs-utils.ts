export function getListTabs(list: HTMLElement): HTMLButtonElement[] {
  return Array.from(
    list.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
  ).filter((tab) => tab.closest('[role="tablist"]') === list)
}

export function getEnabledListTabs(list: HTMLElement): HTMLButtonElement[] {
  return getListTabs(list).filter((tab) => !tab.matches(':disabled'))
}

export function getTabbableTabValue(
  list: HTMLElement,
  focusedValue: string | undefined,
  selectedValue: string | undefined,
): string | undefined {
  const enabledValues = getEnabledListTabs(list)
    .map((tab) => tab.dataset.value)
    .filter((value): value is string => value !== undefined)

  if (focusedValue !== undefined && enabledValues.includes(focusedValue)) {
    return focusedValue
  }
  if (selectedValue !== undefined && enabledValues.includes(selectedValue)) {
    return selectedValue
  }
  return enabledValues[0]
}

export function observeTabsList(
  list: HTMLElement,
  onChange: () => void,
): () => void {
  const observer = new MutationObserver(onChange)
  observer.observe(list, {
    attributeFilter: ['data-value', 'disabled', 'role'],
    attributes: true,
    childList: true,
    subtree: true,
  })

  let ancestor = list.parentElement
  while (ancestor) {
    if (ancestor.localName === 'fieldset') {
      observer.observe(ancestor, {
        attributeFilter: ['disabled'],
        attributes: true,
      })
    }
    ancestor = ancestor.parentElement
  }

  return () => observer.disconnect()
}
