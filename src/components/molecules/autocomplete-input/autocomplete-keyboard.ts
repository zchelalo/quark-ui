import type { Dispatch, KeyboardEvent, RefObject, SetStateAction } from 'react'
import type { AutocompleteOption } from '@/components/molecules/autocomplete-input'
import { findRetryButton, focusOutside } from '@/lib/focus-navigation'

export interface AutocompleteKeyboardOptions {
  activeOption: AutocompleteOption | undefined
  close: (restoreFocus: boolean) => void
  filtered: AutocompleteOption[]
  inputRef: RefObject<HTMLInputElement | null>
  panelOpen: boolean
  panelRef: RefObject<HTMLDivElement | null>
  selectOption: (option: AutocompleteOption) => void
  setActiveIndex: Dispatch<SetStateAction<number>>
  setOpen: (open: boolean) => void
  showListbox: boolean
}

export function createAutocompleteKeyboardHandlers({
  activeOption,
  close,
  filtered,
  inputRef,
  panelOpen,
  panelRef,
  selectOption,
  setActiveIndex,
  setOpen,
  showListbox,
}: AutocompleteKeyboardOptions) {
  const moveActive = (direction: 1 | -1) => {
    if (!panelOpen) {
      setOpen(true)
      setActiveIndex(
        showListbox && filtered.length > 0
          ? direction === 1
            ? 0
            : filtered.length - 1
          : -1,
      )
      return
    }
    if (!showListbox || filtered.length === 0) {
      setActiveIndex(-1)
      return
    }
    setActiveIndex((current) => {
      if (current < 0 || current >= filtered.length) {
        return direction === 1 ? 0 : filtered.length - 1
      }
      return (current + direction + filtered.length) % filtered.length
    })
  }

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(1)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(-1)
      return
    }
    if (event.key === 'Enter' && panelOpen && showListbox && activeOption) {
      event.preventDefault()
      selectOption(activeOption)
      return
    }
    if (event.key === 'Escape' && panelOpen) {
      event.preventDefault()
      event.stopPropagation()
      close(true)
      return
    }
    if (event.key === 'Tab' && panelOpen) {
      if (!event.shiftKey) {
        const retry = findRetryButton(panelRef.current)
        if (retry) {
          event.preventDefault()
          retry.focus()
          return
        }
      }
      close(false)
    }
  }

  const onRetryKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'Tab') {
      return
    }
    if (event.shiftKey) {
      event.preventDefault()
      inputRef.current?.focus()
      return
    }
    const moved = focusOutside(inputRef.current, panelRef.current, false)
    if (moved) {
      event.preventDefault()
    }
    close(false)
  }

  return { onInputKeyDown, onRetryKeyDown }
}
