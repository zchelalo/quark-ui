import {
  forwardRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type UIEvent as ReactUIEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import styles from '@/components/molecules/select/select.module.css'
import type {
  SelectOption,
  SelectProps,
  SelectSearchBy,
} from '@/components/molecules/select/types'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { cx } from '@/lib/cx'
import { useOverlayLayer } from '@/lib/overlay-layer-context'
import type { ControlSize } from '@/types/control'

const sizeClasses: Record<ControlSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

const focusableSelector =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function optionText(option: SelectOption): string {
  if (option.textValue) {
    return option.textValue
  }
  return typeof option.label === 'string' ? option.label : option.value
}

function filterOptions(
  options: SelectOption[],
  query: string,
  searchBy: SelectSearchBy,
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

function ChevronIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  )
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(
  function Select(props, ref) {
    const {
      options,
      value,
      defaultValue = '',
      onChange,
      id,
      name,
      className,
      triggerClassName,
      listClassName,
      placeholder = 'Selecciona una opción',
      selectedLabel,
      disabled = false,
      controlSize = 'md',
      listPosition = 'auto',
      renderListItem,
      emptyLabel = 'Sin resultados',
      loadingLabel = 'Cargando opciones…',
      errorLabel = 'No se pudieron cargar las opciones.',
      retryLabel = 'Reintentar',
      searchPlaceholder = 'Buscar…',
      searchLabel = 'Buscar opciones',
      portalContainer,
    } = props

    const searchMode = props.searchMode ?? 'none'
    const searchBy =
      props.searchMode === 'local' ? (props.searchBy ?? 'both') : 'both'
    const remote = props.searchMode === 'remote' ? props : null
    const localSearch = searchMode === 'local'

    const [open, setOpen] = useState(false)
    const [internalValue, setInternalValue] = useState(defaultValue)
    const [localQuery, setLocalQuery] = useState('')
    const [activeIndex, setActiveIndex] = useState(-1)

    const triggerRef = useRef<HTMLButtonElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const searchRef = useRef<HTMLInputElement>(null)
    const optionRefs = useRef<(HTMLDivElement | null)[]>([])
    const filteredRef = useRef<SelectOption[]>([])
    const loadMoreLengthRef = useRef(-1)
    const typeaheadRef = useRef<{
      value: string
      timer: ReturnType<typeof setTimeout> | undefined
    }>({ value: '', timer: undefined })

    const listId = useId()
    const controlled = value !== undefined
    const currentValue = controlled ? value : internalValue
    const overlayTarget = useOverlayLayer(portalContainer)
    const portalTarget =
      overlayTarget ?? (typeof document === 'undefined' ? null : document.body)

    const selectedOption = options.find(
      (option) => option.value === currentValue,
    )
    const hasSelectedLabel = Boolean(selectedLabel)
    const displayLabel =
      selectedOption !== undefined
        ? selectedOption.label
        : hasSelectedLabel
          ? selectedLabel
          : placeholder

    const filteredOptions = localSearch
      ? filterOptions(options, localQuery, searchBy)
      : options
    filteredRef.current = filteredOptions
    const optionsKey = filteredOptions
      .map((option) => `${option.value}:${option.disabled ? '1' : '0'}`)
      .join('|')
    const activeOption =
      activeIndex >= 0 ? filteredOptions[activeIndex] : undefined
    const activeOptionId =
      open && activeOption ? `${listId}-option-${activeIndex}` : undefined
    const queryValue =
      searchMode === 'remote' ? (remote?.searchValue ?? '') : localQuery
    const isLoading = remote?.isLoading ?? false
    const isError = remote?.isError ?? false
    const isLoadingMore = remote?.isLoadingMore ?? false
    const hasMore = remote?.hasMore ?? false

    const floating = useFloatingPanel({
      open,
      triggerRef,
      panelRef,
      position: listPosition,
      matchTriggerWidth: true,
    })

    useImperativeHandle(ref, () => triggerRef.current as HTMLButtonElement, [])

    // optionsKey captures reordering after local/remote filtering.
    // biome-ignore lint/correctness/useExhaustiveDependencies: filteredRef is stable.
    useEffect(() => {
      if (!open) {
        setActiveIndex(-1)
        return
      }

      setActiveIndex(() => {
        const selected = filteredRef.current.findIndex(
          (option) => option.value === currentValue,
        )
        if (selected >= 0) {
          return selected
        }
        return filteredRef.current.findIndex((option) => !option.disabled)
      })
    }, [open, optionsKey, currentValue])

    useEffect(() => {
      if (!open || searchMode === 'none') {
        return
      }
      const frame = requestAnimationFrame(() => searchRef.current?.focus())
      return () => cancelAnimationFrame(frame)
    }, [open, searchMode])

    useEffect(() => {
      if (!open || activeIndex < 0) {
        return
      }
      optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' })
    }, [activeIndex, open])

    useEffect(() => {
      if (!open) {
        return
      }

      const onPointerDown = (event: PointerEvent) => {
        const target = event.target as Node
        if (
          triggerRef.current?.contains(target) ||
          panelRef.current?.contains(target)
        ) {
          return
        }
        setOpen(false)
        setLocalQuery('')
      }

      document.addEventListener('pointerdown', onPointerDown, true)
      return () =>
        document.removeEventListener('pointerdown', onPointerDown, true)
    }, [open])

    useEffect(() => {
      return () => {
        if (typeaheadRef.current.timer) {
          clearTimeout(typeaheadRef.current.timer)
        }
      }
    }, [])

    // biome-ignore lint/correctness/useExhaustiveDependencies: reset the lock for a new page set.
    useEffect(() => {
      loadMoreLengthRef.current = -1
    }, [queryValue, options.length])

    const close = (focusTrigger: boolean) => {
      setOpen(false)
      setLocalQuery('')
      if (focusTrigger) {
        triggerRef.current?.focus()
      }
    }

    const choose = (option: SelectOption) => {
      if (option.disabled) {
        return
      }
      if (!controlled) {
        setInternalValue(option.value)
      }
      onChange?.(option.value)
      close(true)
    }

    const moveActive = (direction: 1 | -1) => {
      if (filteredOptions.length === 0) {
        return
      }
      let next = activeIndex
      for (let step = 0; step < filteredOptions.length; step += 1) {
        next =
          (next + direction + filteredOptions.length) % filteredOptions.length
        const option = filteredOptions[next]
        if (option && !option.disabled) {
          setActiveIndex(next)
          return
        }
      }
    }

    const openPanel = () => {
      if (disabled) {
        return
      }
      setOpen(true)
    }

    const focusOutside = (backwards: boolean) => {
      const trigger = triggerRef.current
      if (!trigger) {
        return
      }
      const focusables = Array.from(
        document.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter(
        (element) =>
          !panelRef.current?.contains(element) &&
          element !== panelRef.current &&
          element.offsetParent !== null,
      )
      const index = focusables.indexOf(trigger)
      const next = focusables[index + (backwards ? -1 : 1)]
      next?.focus()
    }

    const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          if (!open) openPanel()
          else moveActive(1)
          return
        case 'ArrowUp':
          event.preventDefault()
          if (!open) openPanel()
          else moveActive(-1)
          return
        case 'Home':
          if (open) {
            event.preventDefault()
            setActiveIndex(0)
          }
          return
        case 'End':
          if (open) {
            event.preventDefault()
            setActiveIndex(filteredOptions.length - 1)
          }
          return
        case 'Enter':
        case ' ':
          event.preventDefault()
          if (!open) openPanel()
          else if (activeOption) choose(activeOption)
          return
        case 'Escape':
          if (open) {
            event.preventDefault()
            event.stopPropagation()
            close(true)
          }
          return
        case 'Tab':
          if (open) {
            setOpen(false)
            setLocalQuery('')
          }
          return
        default:
          if (
            event.key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
          ) {
            event.preventDefault()
            if (searchMode !== 'none') {
              openPanel()
              requestAnimationFrame(() => {
                searchRef.current?.focus()
                if (searchMode === 'local') {
                  setLocalQuery(event.key)
                } else {
                  remote?.onSearchChange(event.key)
                }
              })
              return
            }
            if (!open) openPanel()
            typeAhead(event.key)
          }
      }
    }

    const typeAhead = (character: string) => {
      const state = typeaheadRef.current
      state.value += character
      if (state.timer) clearTimeout(state.timer)
      state.timer = setTimeout(() => {
        state.value = ''
      }, 500)

      const query = normalize(state.value)
      const start = activeIndex >= 0 ? activeIndex + 1 : 0
      for (let step = 0; step < filteredOptions.length; step += 1) {
        const index = (start + step) % filteredOptions.length
        const option = filteredOptions[index]
        if (
          option &&
          !option.disabled &&
          normalize(optionText(option)).startsWith(query)
        ) {
          setActiveIndex(index)
          return
        }
      }
    }

    const onSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          moveActive(1)
          return
        case 'ArrowUp':
          event.preventDefault()
          moveActive(-1)
          return
        case 'Home':
          event.preventDefault()
          setActiveIndex(0)
          return
        case 'End':
          event.preventDefault()
          setActiveIndex(filteredOptions.length - 1)
          return
        case 'Enter':
          event.preventDefault()
          if (activeOption) choose(activeOption)
          return
        case 'Escape':
          event.preventDefault()
          event.stopPropagation()
          close(true)
          return
        case 'Tab':
          event.preventDefault()
          close(false)
          focusOutside(event.shiftKey)
          return
        default:
      }
    }

    const onListScroll = (event: ReactUIEvent<HTMLDivElement>) => {
      if (!remote || !hasMore || isLoadingMore || isError) {
        return
      }
      const list = event.currentTarget
      const remaining = list.scrollHeight - list.scrollTop - list.clientHeight
      if (remaining <= 24 && loadMoreLengthRef.current !== options.length) {
        loadMoreLengthRef.current = options.length
        remote.onLoadMore?.()
      }
    }

    const renderState = () => {
      if (isLoading && options.length === 0) {
        return (
          <div className={styles.state} role="status">
            {loadingLabel}
          </div>
        )
      }
      if (isError && options.length === 0) {
        return (
          <div className={styles.state}>
            <span>{errorLabel}</span>
            {remote?.onRetry ? (
              <button
                className={styles.retry}
                onClick={() => remote.onRetry?.()}
                type="button"
              >
                {retryLabel}
              </button>
            ) : null}
          </div>
        )
      }
      if (filteredOptions.length === 0) {
        return <div className={styles.state}>{emptyLabel}</div>
      }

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
                onClick={() => choose(option)}
                onPointerMove={() => {
                  if (!option.disabled) setActiveIndex(index)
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
          {isLoadingMore ? (
            <div className={styles.state} role="status">
              {loadingLabel}
            </div>
          ) : null}
          {isError && options.length > 0 ? (
            <div className={styles.state}>
              <span>{errorLabel}</span>
              {remote?.onRetry ? (
                <button
                  className={styles.retry}
                  onClick={() => remote.onRetry?.()}
                  type="button"
                >
                  {retryLabel}
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      )
    }

    return (
      <div className={cx(styles.root, className)}>
        <button
          {...(props['aria-label']
            ? { 'aria-label': props['aria-label'] }
            : {})}
          {...(props['aria-labelledby']
            ? { 'aria-labelledby': props['aria-labelledby'] }
            : {})}
          aria-activedescendant={activeOptionId}
          aria-controls={listId}
          aria-describedby={props['aria-describedby']}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-invalid={props['aria-invalid']}
          className={cx(
            styles.trigger,
            sizeClasses[controlSize],
            open && styles.isOpen,
            disabled && styles.isDisabled,
            triggerClassName,
          )}
          disabled={disabled}
          id={id}
          onClick={() => (open ? close(true) : openPanel())}
          onKeyDown={onTriggerKeyDown}
          ref={triggerRef}
          role="combobox"
          type="button"
        >
          <span
            className={cx(
              styles.value,
              selectedOption === undefined &&
                !hasSelectedLabel &&
                styles.isPlaceholder,
            )}
          >
            {displayLabel}
          </span>
          <span className={styles.chevron}>
            <ChevronIcon />
          </span>
        </button>

        {name ? <input name={name} type="hidden" value={currentValue} /> : null}

        {open && portalTarget
          ? createPortal(
              <div
                className={cx(styles.panel, listClassName)}
                data-overlay-open="true"
                ref={panelRef}
                style={floating.styles}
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
                      onChange={(event) => {
                        if (searchMode === 'remote') {
                          remote?.onSearchChange(event.target.value)
                        } else {
                          setLocalQuery(event.target.value)
                        }
                        setOpen(true)
                      }}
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
                  {renderState()}
                </div>
              </div>,
              portalTarget,
            )
          : null}
      </div>
    )
  },
)
