import type { CSSProperties, ReactNode, RefObject, UIEvent } from 'react'
import { createPortal } from 'react-dom'
import styles from '@/components/molecules/select/select.module.css'
import { CheckIcon } from '@/components/molecules/select/select-icons'
import type {
  SelectOption,
  SelectProps,
} from '@/components/molecules/select/types'
import { cx } from '@/lib/cx'

export interface SelectPanelProps {
  activeIndex: number
  activeOptionId?: string
  currentValue: string
  emptyLabel: string
  errorLabel: string
  filteredOptions: SelectOption[]
  hasOptions: boolean
  isError: boolean
  isLoading: boolean
  isLoadingMore: boolean
  listClassName?: string
  listId: string
  loadingLabel: string
  onActiveIndexChange: (index: number) => void
  onListScroll: (event: UIEvent<HTMLDivElement>) => void
  onRetry?: () => void
  onSearchChange: (value: string) => void
  onSearchKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void
  onSelect: (option: SelectOption) => void
  optionRefs: RefObject<(HTMLDivElement | null)[]>
  panelRef: RefObject<HTMLDivElement | null>
  panelStyle: CSSProperties
  portalTarget: Element | DocumentFragment
  queryValue: string
  renderListItem?: SelectProps['renderListItem']
  retryLabel: string
  searchLabel: string
  searchMode: 'none' | 'local' | 'remote'
  searchPlaceholder: string
  searchRef: RefObject<HTMLInputElement | null>
}

function PanelState({
  children,
  role,
}: {
  children: ReactNode
  role?: 'status'
}) {
  return (
    <div className={styles.state} role={role}>
      {children}
    </div>
  )
}

function ErrorState({
  errorLabel,
  onRetry,
  retryLabel,
}: {
  errorLabel: string
  onRetry?: () => void
  retryLabel: string
}) {
  return (
    <PanelState>
      <span>{errorLabel}</span>
      {onRetry ? (
        <button
          className={styles.retry}
          onClick={() => onRetry()}
          type="button"
        >
          {retryLabel}
        </button>
      ) : null}
    </PanelState>
  )
}

function OptionsList({
  activeIndex,
  currentValue,
  filteredOptions,
  listId,
  onActiveIndexChange,
  onSelect,
  optionRefs,
  renderListItem,
}: Pick<
  SelectPanelProps,
  | 'activeIndex'
  | 'currentValue'
  | 'filteredOptions'
  | 'listId'
  | 'onActiveIndexChange'
  | 'onSelect'
  | 'optionRefs'
  | 'renderListItem'
>) {
  return (
    <>
      {filteredOptions.map((option, index) => {
        const active = index === activeIndex
        const selected = option.value === currentValue
        return (
          // biome-ignore lint/a11y/useFocusableInteractive: the combobox controls the active option.
          // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard selection is handled by the combobox.
          <div
            aria-disabled={option.disabled || undefined}
            aria-selected={selected}
            className={cx(
              styles.option,
              active && styles.isActive,
              selected && styles.isSelected,
              option.disabled && styles.isDisabled,
            )}
            id={`${listId}-option-${index}`}
            key={option.value}
            onClick={() => onSelect(option)}
            onPointerMove={() => {
              if (!option.disabled) onActiveIndexChange(index)
            }}
            ref={(node) => {
              optionRefs.current[index] = node
            }}
            role="option"
          >
            <span className={styles.optionLabel}>
              {renderListItem
                ? renderListItem(option, { active, selected })
                : option.label}
            </span>
            {selected ? (
              <span className={styles.check}>
                <CheckIcon />
              </span>
            ) : null}
          </div>
        )
      })}
    </>
  )
}

export function SelectPanel(props: SelectPanelProps) {
  const {
    activeOptionId,
    emptyLabel,
    errorLabel,
    filteredOptions,
    hasOptions,
    isError,
    isLoading,
    isLoadingMore,
    listClassName,
    listId,
    loadingLabel,
    onListScroll,
    onRetry,
    onSearchChange,
    onSearchKeyDown,
    panelRef,
    panelStyle,
    portalTarget,
    queryValue,
    retryLabel,
    searchLabel,
    searchMode,
    searchPlaceholder,
    searchRef,
  } = props

  const showInitialError = isError && !hasOptions
  const showInitialLoading = isLoading && !hasOptions

  return createPortal(
    <div
      className={cx(styles.panel, listClassName)}
      data-overlay-open="true"
      ref={panelRef}
      style={panelStyle}
    >
      {searchMode !== 'none' ? (
        <div className={styles.searchRow}>
          <input
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-label={searchLabel}
            autoComplete="off"
            className={styles.search}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={onSearchKeyDown}
            placeholder={searchPlaceholder}
            ref={searchRef}
            type="search"
            value={queryValue}
          />
        </div>
      ) : null}
      <div
        className={styles.list}
        id={listId}
        onScroll={onListScroll}
        role="listbox"
      >
        {showInitialLoading ? (
          <PanelState role="status">{loadingLabel}</PanelState>
        ) : showInitialError ? (
          <ErrorState
            errorLabel={errorLabel}
            onRetry={onRetry}
            retryLabel={retryLabel}
          />
        ) : filteredOptions.length === 0 ? (
          <PanelState>{emptyLabel}</PanelState>
        ) : (
          <>
            <OptionsList {...props} />
            {isLoadingMore ? (
              <PanelState role="status">{loadingLabel}</PanelState>
            ) : null}
            {isError ? (
              <ErrorState
                errorLabel={errorLabel}
                onRetry={onRetry}
                retryLabel={retryLabel}
              />
            ) : null}
          </>
        )}
      </div>
    </div>,
    portalTarget,
  )
}
