import type { CSSProperties, KeyboardEvent, ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import styles from '@/components/molecules/multi-select/multi-select.module.css'
import { CheckIcon } from '@/components/molecules/select/select-icons'
import { focusOutside } from '@/lib/focus-navigation'

export interface MultiSelectPanelOption {
  disabled?: boolean
  label: ReactNode
  value: string
}

export interface MultiSelectPanelProps {
  emptyMessage: string
  filtered: MultiSelectPanelOption[]
  label: string
  listId: string
  listRef: RefObject<HTMLDivElement | null>
  onClose: (restoreFocus: boolean) => void
  onQueryChange: (value: string) => void
  onToggle: (option: MultiSelectPanelOption) => void
  panelRef: RefObject<HTMLDivElement | null>
  panelStyle: CSSProperties
  portalTarget: Element | DocumentFragment
  query: string
  searchLabel: string
  searchMode: 'none' | 'local'
  searchPlaceholder: string
  selected: Set<string>
  triggerRef: RefObject<HTMLButtonElement | null>
}

export function MultiSelectPanel({
  emptyMessage,
  filtered,
  label,
  listId,
  listRef,
  onClose,
  onQueryChange,
  onToggle,
  panelRef,
  panelStyle,
  portalTarget,
  query,
  searchLabel,
  searchMode,
  searchPlaceholder,
  selected,
  triggerRef,
}: MultiSelectPanelProps) {
  const focusOption = (direction: 1 | -1, last = false) => {
    const panel = panelRef.current
    if (!panel) {
      return
    }
    const options = Array.from(
      panel.querySelectorAll<HTMLElement>(
        '[role="option"]:not([aria-disabled="true"])',
      ),
    )
    if (options.length === 0) {
      return
    }
    if (last) {
      options[options.length - 1]?.focus()
      return
    }
    const active = document.activeElement as HTMLElement
    const current = options.indexOf(active)
    if (current === -1) {
      options[direction === 1 ? 0 : options.length - 1]?.focus()
      return
    }
    options[(current + direction + options.length) % options.length]?.focus()
  }

  const handleTab = (event: KeyboardEvent<HTMLElement>) => {
    const moved = focusOutside(
      triggerRef.current,
      panelRef.current,
      event.shiftKey,
    )
    if (moved) {
      event.preventDefault()
    }
    onClose(false)
  }

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Tab') {
      handleTab(event)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusOption(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusOption(-1)
    }
  }

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') {
      handleTab(event)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusOption(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusOption(-1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      panelRef.current
        ?.querySelector<HTMLElement>(
          '[role="option"]:not([aria-disabled="true"])',
        )
        ?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      focusOption(1, true)
    } else if (event.key === 'Enter' || event.key === ' ') {
      const active = document.activeElement
      if (
        active instanceof HTMLElement &&
        active.getAttribute('role') === 'option'
      ) {
        const option = filtered.find(
          (candidate) => candidate.value === active.dataset.value,
        )
        if (option) {
          event.preventDefault()
          onToggle(option)
        }
      }
    }
  }

  return createPortal(
    <div
      className={styles.panel}
      data-overlay-open="true"
      ref={panelRef}
      style={panelStyle}
    >
      {searchMode === 'local' ? (
        <input
          aria-controls={`${listId}-listbox`}
          aria-label={searchLabel}
          autoComplete="off"
          className={styles.search}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={handleSearchKeyDown}
          placeholder={searchPlaceholder}
          type="search"
          value={query}
        />
      ) : null}
      <div
        aria-label={label}
        aria-multiselectable="true"
        className={styles.list}
        id={`${listId}-listbox`}
        onKeyDown={handleListKeyDown}
        ref={listRef}
        role="listbox"
        tabIndex={-1}
      >
        {filtered.map((option) => {
          const isSelected = selected.has(option.value)
          return (
            <button
              aria-disabled={option.disabled ? 'true' : undefined}
              aria-selected={isSelected}
              className={styles.option}
              data-value={option.value}
              key={option.value}
              onClick={() => onToggle(option)}
              role="option"
              tabIndex={-1}
              type="button"
            >
              <span aria-hidden="true" className={styles.check}>
                {isSelected ? <CheckIcon /> : null}
              </span>
              <span className={styles.optionLabel}>{option.label}</span>
            </button>
          )
        })}
      </div>
      {filtered.length === 0 ? (
        <p className={styles.empty}>{emptyMessage}</p>
      ) : null}
    </div>,
    portalTarget,
  )
}
