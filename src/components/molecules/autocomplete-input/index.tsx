import {
  type ChangeEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import styles from '@/components/molecules/autocomplete-input/autocomplete-input.module.css'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { cx } from '@/lib/cx'
import { useOverlayLayer } from '@/lib/overlay-layer-context'

export interface AutocompleteOption {
  description?: ReactNode
  label: string
  value: string
}

export interface AutocompleteInputProps {
  className?: string
  defaultValue?: string
  disabled?: boolean
  emptyMessage?: string
  errorMessage?: string
  id?: string
  isLoading?: boolean
  label: string
  mode?: 'local' | 'remote'
  name?: string
  onRetry?: () => void
  onSelect?: (option: AutocompleteOption) => void
  onValueChange?: (value: string) => void
  options: AutocompleteOption[]
  placeholder?: string
  portalContainer?: HTMLElement | null
  retryLabel?: string
  value?: string
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export const AutocompleteInput = forwardRef<
  HTMLInputElement,
  AutocompleteInputProps
>(function AutocompleteInput(
  {
    className,
    defaultValue = '',
    disabled = false,
    emptyMessage = 'Sin resultados.',
    errorMessage,
    id,
    isLoading = false,
    label,
    mode = 'local',
    name,
    onRetry,
    onSelect,
    onValueChange,
    options,
    placeholder,
    portalContainer,
    retryLabel = 'Reintentar',
    value: controlledValue,
  },
  ref,
) {
  const [internalValue, setInternalValue] = useState(defaultValue)
  const controlled = controlledValue !== undefined
  const value = controlled ? controlledValue : internalValue
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const overlayTarget = useOverlayLayer(portalContainer)
  const portalTarget =
    overlayTarget ?? (typeof document === 'undefined' ? null : document.body)

  const query = value.trim()
  const filtered =
    mode === 'remote' || query === ''
      ? options
      : options.filter((option) => {
          const searchable = normalize(`${option.label} ${option.value}`)
          return searchable.includes(normalize(query))
        })

  const floating = useFloatingPanel({
    open,
    triggerRef: inputRef,
    panelRef,
    position: 'below',
    maxHeight: 300,
    matchTriggerWidth: true,
  })

  const setValue = (next: string) => {
    if (!controlled) {
      setInternalValue(next)
    }
    onValueChange?.(next)
  }

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false)
    setActiveIndex(-1)
    if (restoreFocus) {
      inputRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    if (!open) {
      return
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) {
        return
      }
      if (
        rootRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return
      }
      close(false)
    }

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [close, open])

  const selectOption = (option: AutocompleteOption) => {
    setValue(option.label)
    onSelect?.(option)
    close(true)
  }

  const moveActive = (direction: 1 | -1) => {
    if (!open) {
      setOpen(true)
      setActiveIndex(direction === 1 ? 0 : Math.max(0, filtered.length - 1))
      return
    }
    if (filtered.length === 0) {
      return
    }
    setActiveIndex((current) => {
      if (current === -1) {
        return direction === 1 ? 0 : filtered.length - 1
      }
      return (current + direction + filtered.length) % filtered.length
    })
  }

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value)
    setOpen(true)
    setActiveIndex(-1)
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
    if (event.key === 'Enter' && open && activeIndex >= 0) {
      const option = filtered[activeIndex]
      if (option) {
        event.preventDefault()
        selectOption(option)
      }
      return
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      close(true)
      return
    }
    if (event.key === 'Tab' && open) {
      setOpen(false)
    }
  }

  return (
    <div className={cx(styles.root, className)} ref={rootRef}>
      <input
        {...(id ? { id } : {})}
        ref={(node) => {
          inputRef.current = node
          if (typeof ref === 'function') {
            ref(node)
          } else if (ref) {
            ref.current = node
          }
        }}
        aria-activedescendant={
          open && activeIndex >= 0
            ? `${listId}-option-${activeIndex}`
            : undefined
        }
        aria-autocomplete="list"
        aria-controls={open ? listId : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
        autoComplete="off"
        className={styles.input}
        disabled={disabled}
        name={name}
        onChange={onInputChange}
        onFocus={() => setOpen(true)}
        onKeyDown={onInputKeyDown}
        placeholder={placeholder}
        role="combobox"
        type="text"
        value={value}
      />

      {open && portalTarget
        ? createPortal(
            <div
              className={styles.panel}
              data-overlay-open="true"
              ref={panelRef}
              style={floating.styles}
            >
              {isLoading ? (
                <p className={styles.status} role="status">
                  Cargando opciones…
                </p>
              ) : errorMessage ? (
                <div className={styles.status} role="alert">
                  <p>{errorMessage}</p>
                  {onRetry ? (
                    <button
                      className={styles.retry}
                      onClick={onRetry}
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
                      onClick={() => selectOption(option)}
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
        : null}
    </div>
  )
})
