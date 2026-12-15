import type { CSSProperties, KeyboardEvent, ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import styles from '@/components/molecules/autocomplete-input/autocomplete-input.module.css'

export interface AutocompletePanelOption {
  description?: ReactNode
  label: string
  value: string
}

export interface AutocompletePanelProps {
  activeIndex: number
  emptyMessage: string
  errorMessage?: string
  filtered: AutocompletePanelOption[]
  isLoading: boolean
  label: string
  listId: string
  loadingLabel: string
  onRetry?: () => void
  onRetryKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void
  onSelect: (option: AutocompletePanelOption) => void
  panelRef: RefObject<HTMLDivElement | null>
  panelStyle: CSSProperties
  portalTarget: Element | DocumentFragment
  retryLabel: string
}

export function AutocompletePanel({
  activeIndex,
  emptyMessage,
  errorMessage,
  filtered,
  isLoading,
  label,
  listId,
  loadingLabel,
  onRetry,
  onRetryKeyDown,
  onSelect,
  panelRef,
  panelStyle,
  portalTarget,
  retryLabel,
}: AutocompletePanelProps) {
  return createPortal(
    <div
      className={styles.panel}
      data-overlay-open="true"
      ref={panelRef}
      style={panelStyle}
    >
      {isLoading ? (
        <p className={styles.status} role="status">
          {loadingLabel}
        </p>
      ) : errorMessage ? (
        <div className={styles.status} role="alert">
          <p>{errorMessage}</p>
          {onRetry ? (
            <button
              className={styles.retry}
              data-overlay-retry=""
              onClick={() => onRetry()}
              onKeyDown={onRetryKeyDown}
              type="button"
            >
              {retryLabel}
            </button>
          ) : null}
        </div>
      ) : (
        <div
          aria-label={label}
          className={styles.list}
          id={listId}
          role="listbox"
        >
          {filtered.map((option, index) => (
            <button
              aria-selected={index === activeIndex}
              className={styles.option}
              id={`${listId}-option-${index}`}
              key={option.value}
              onClick={() => onSelect(option)}
              onMouseDown={(event) => event.preventDefault()}
              role="option"
              tabIndex={-1}
              type="button"
            >
              <span className={styles.optionLabel}>{option.label}</span>
              {option.description ? (
                <span className={styles.optionDescription}>
                  {option.description}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      )}
      {!isLoading && !errorMessage && filtered.length === 0 ? (
        <p className={styles.status}>{emptyMessage}</p>
      ) : null}
    </div>,
    portalTarget,
  )
}
