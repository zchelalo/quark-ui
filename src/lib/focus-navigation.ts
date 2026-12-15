export const focusableSelector = [
  'a[href]',
  'area[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'iframe',
  'summary',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(', ')

function isInsideDetailsSummary(
  element: HTMLElement,
  details: HTMLElement,
): boolean {
  const summary = Array.from(details.children).find(
    (child): child is HTMLElement => child.localName === 'summary',
  )
  return Boolean(summary && (summary === element || summary.contains(element)))
}

export function isVisibleElement(element: HTMLElement): boolean {
  let current: HTMLElement | null = element

  while (current) {
    if (
      current.hidden ||
      current.hasAttribute('inert') ||
      current.getAttribute('aria-hidden') === 'true'
    ) {
      return false
    }
    if (
      current !== element &&
      current.localName === 'details' &&
      !(current as HTMLDetailsElement).open &&
      !isInsideDetailsSummary(element, current)
    ) {
      return false
    }
    const style = window.getComputedStyle(current)
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.visibility === 'collapse'
    ) {
      return false
    }
    current = current.parentElement
  }

  return true
}

function isDisabledElement(element: HTMLElement): boolean {
  return (
    element.matches(':disabled') ||
    element.getAttribute('aria-disabled') === 'true'
  )
}

function getElementTabIndex(element: HTMLElement): number {
  const attribute = element.getAttribute('tabindex')
  if (attribute !== null) {
    const parsed = Number.parseInt(attribute, 10)
    if (!Number.isNaN(parsed)) {
      return parsed
    }
  }
  if (
    element.isContentEditable ||
    (element.hasAttribute('contenteditable') &&
      element.getAttribute('contenteditable') !== 'false')
  ) {
    return 0
  }
  return element.tabIndex
}

export function isTabbableElement(element: HTMLElement): boolean {
  if (isDisabledElement(element) || !isVisibleElement(element)) {
    return false
  }
  return getElementTabIndex(element) >= 0
}

export function findModalDialog(
  element: HTMLElement | null,
): HTMLDialogElement | null {
  let dialog = element?.closest('dialog') as HTMLDialogElement | null
  while (dialog) {
    if (dialog.open) {
      try {
        if (dialog.matches(':modal')) {
          return dialog
        }
      } catch {
        return null
      }
    }
    dialog = dialog.parentElement?.closest('dialog') as HTMLDialogElement | null
  }
  return null
}

export function getTabbableElements(
  root: ParentNode,
  exclude?: HTMLElement | null,
): HTMLElement[] {
  const elements = Array.from(
    root.querySelectorAll<HTMLElement>(focusableSelector),
  ).filter(
    (element) =>
      !(exclude && (element === exclude || exclude.contains(element))) &&
      isTabbableElement(element),
  )

  return elements
    .map((element, order) => ({
      element,
      order,
      tabIndex: getElementTabIndex(element),
    }))
    .sort((left, right) => {
      const leftPositive = left.tabIndex > 0
      const rightPositive = right.tabIndex > 0
      if (leftPositive && rightPositive) {
        return left.tabIndex - right.tabIndex || left.order - right.order
      }
      if (leftPositive !== rightPositive) {
        return leftPositive ? -1 : 1
      }
      return left.order - right.order
    })
    .map((entry) => entry.element)
}

function focusTabbableElement(element: HTMLElement | undefined): boolean {
  if (!element) {
    return false
  }
  element.focus()
  return element.ownerDocument.activeElement === element
}

export function wrapTabbableFocus(
  tabbables: HTMLElement[],
  backwards: boolean,
): boolean {
  const active = document.activeElement
  if (!(active instanceof HTMLElement)) {
    return false
  }
  const index = tabbables.indexOf(active)
  if (index === -1) {
    return false
  }

  if (backwards && index === 0) {
    return focusTabbableElement(tabbables[tabbables.length - 1])
  }
  if (!backwards && index === tabbables.length - 1) {
    return focusTabbableElement(tabbables[0])
  }
  return false
}

export function focusOutside(
  anchor: HTMLElement | null,
  panel: HTMLElement | null,
  backwards: boolean,
): boolean {
  if (!anchor) {
    return false
  }

  anchor.focus()
  const modal = findModalDialog(anchor)
  if (!modal) {
    return false
  }

  return wrapTabbableFocus(getTabbableElements(modal, panel), backwards)
}

export function findRetryButton(
  panel: HTMLElement | null,
): HTMLButtonElement | null {
  return (
    panel?.querySelector<HTMLButtonElement>(
      '[data-overlay-retry]:not(:disabled)',
    ) ?? null
  )
}
