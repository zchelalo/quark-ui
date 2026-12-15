import type { RefObject } from 'react'
import {
  focusableSelector,
  getTabbableElements,
  isVisibleElement,
} from '@/lib/focus-navigation'

export function isValidInitialFocusTarget(
  element: HTMLElement | null | undefined,
  dialog: HTMLDialogElement,
): element is HTMLElement {
  return Boolean(
    element &&
      dialog.contains(element) &&
      !element.matches(':disabled') &&
      element.getAttribute('aria-disabled') !== 'true' &&
      isVisibleElement(element) &&
      element.matches(focusableSelector),
  )
}

function tryFocusTarget(
  element: HTMLElement | null | undefined,
  dialog: HTMLDialogElement,
): boolean {
  if (!isValidInitialFocusTarget(element, dialog)) {
    return false
  }
  element.focus()
  return element.ownerDocument.activeElement === element
}

export function focusInitialFocusTarget(
  dialog: HTMLDialogElement,
  initialFocusRef: RefObject<HTMLElement | null> | undefined,
  heading: HTMLElement | null,
): HTMLElement | null {
  const candidates = [
    initialFocusRef?.current,
    ...Array.from(
      dialog.querySelectorAll<HTMLElement>('[data-dialog-initial-focus]'),
    ),
    dialog.querySelector<HTMLElement>('[data-dialog-close]'),
    ...getTabbableElements(dialog),
    heading,
  ]

  for (const candidate of candidates) {
    if (candidate && tryFocusTarget(candidate, dialog)) {
      return candidate
    }
  }

  return null
}
