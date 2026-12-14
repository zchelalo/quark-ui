import {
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
import styles from '@/components/molecules/multi-select/multi-select.module.css'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { cx } from '@/lib/cx'
import { useOverlayLayer } from '@/lib/overlay-layer-context'

export interface MultiSelectOption {
  disabled?: boolean
  label: ReactNode
  textValue?: string
  value: string
}

export interface MultiSelectProps {
  className?: string
  defaultValue?: string[]
  disabled?: boolean
  label: string
  name?: string
  onChange?: (values: string[]) => void
  options: MultiSelectOption[]
  placeholder?: string
  portalContainer?: HTMLElement | null
  searchBy?: 'label' | 'value' | 'both'
  searchMode?: 'none' | 'local'
  value?: string[]
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function textOf(option: MultiSelectOption): string {
  return (
    option.textValue ??
    (typeof option.label === 'string' ? option.label : option.value)
  )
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
      strokeWidth="2"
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

export const MultiSelect = forwardRef<HTMLDivElement, MultiSelectProps>(
  function MultiSelect(
    {
      className,
      defaultValue = [],
      disabled = false,
      label,
      name,
      onChange,
      options,
      placeholder = 'Elige opciones',
      portalContainer,
      searchBy = 'both',
      searchMode = 'none',
      value: controlledValue,
    },
    ref,
  ) {
    const [internalValue, setInternalValue] = useState<string[]>(defaultValue)
    const controlled = controlledValue !== undefined
    const values = controlled ? controlledValue : internalValue
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const rootRef = useRef<HTMLDivElement>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const listId = useId()
    const overlayTarget = useOverlayLayer(portalContainer)
    const portalTarget =
      overlayTarget ?? (typeof document === 'undefined' ? null : document.body)

    const selected = new Set(values)
    const selectedOptions = options.filter((option) =>
      selected.has(option.value),
    )
    const normalizedQuery = normalize(query.trim())
    const filtered = options.filter((option) => {
      if (searchMode === 'none' || normalizedQuery === '') {
        return true
      }
      const byLabel = normalize(textOf(option)).includes(normalizedQuery)
      const byValue = normalize(option.value).includes(normalizedQuery)
      return searchBy === 'label'
        ? byLabel
        : searchBy === 'value'
          ? byValue
          : byLabel || byValue
    })

    const floating = useFloatingPanel({
      open,
      triggerRef,
      panelRef,
      position: 'below',
      maxHeight: 300,
    })

    const setValues = (next: string[]) => {
      if (!controlled) {
        setInternalValue(next)
      }
      onChange?.(next)
    }

    const setRootRef = (node: HTMLDivElement | null) => {
      rootRef.current = node
      if (typeof ref === 'function') {
        ref(node)
      } else if (ref) {
        ref.current = node
      }
    }

    const toggleValue = (option: MultiSelectOption) => {
      if (option.disabled) {
        return
      }
      setValues(
        selected.has(option.value)
          ? values.filter((value) => value !== option.value)
          : [...values, option.value],
      )
    }

    const close = useCallback((restoreFocus: boolean) => {
      setOpen(false)
      if (restoreFocus) {
        triggerRef.current?.focus()
      }
    }, [])

    useEffect(() => {
      if (!open) {
        setQuery('')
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

    useEffect(() => {
      if (!open || !floating.ready) {
        return
      }
      const first = panelRef.current?.querySelector<HTMLElement>(
        '[role="option"]:not([aria-disabled="true"])',
      )
      ;(first ?? listRef.current)?.focus()
    }, [floating.ready, open])

    const moveFocus = (direction: 1 | -1, last = false) => {
      const panel = panelRef.current
      if (!panel) {
        return
      }
      const optionsInPanel = Array.from(
        panel.querySelectorAll<HTMLElement>(
          '[role="option"]:not([aria-disabled="true"])',
        ),
      )
      if (optionsInPanel.length === 0) {
        return
      }
      if (last) {
        optionsInPanel[optionsInPanel.length - 1]?.focus()
        return
      }
      const current = optionsInPanel.indexOf(
        document.activeElement as HTMLElement,
      )
      const origin = current === -1 ? 0 : current
      optionsInPanel[
        (origin + direction + optionsInPanel.length) % optionsInPanel.length
      ]?.focus()
    }

    const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Tab') {
        close(false)
        return
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        moveFocus(1)
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        moveFocus(-1)
        return
      }
      if (event.key === 'Home') {
        event.preventDefault()
        const first = panelRef.current?.querySelector<HTMLElement>(
          '[role="option"]:not([aria-disabled="true"])',
        )
        first?.focus()
        return
      }
      if (event.key === 'End') {
        event.preventDefault()
        moveFocus(1, true)
        return
      }
      if (event.key === 'Enter' || event.key === ' ') {
        const current = document.activeElement
        if (
          current instanceof HTMLElement &&
          current.getAttribute('role') === 'option'
        ) {
          event.preventDefault()
          const option = options.find(
            (candidate) => candidate.value === current.dataset.value,
          )
          if (option) {
            toggleValue(option)
          }
        }
      }
    }

    const summary =
      selectedOptions.length > 0
        ? `${selectedOptions.length} seleccionados`
        : placeholder

    return (
      <>
        <div
          className={cx(styles.root, className)}
          data-disabled={disabled ? 'true' : undefined}
          ref={setRootRef}
        >
          <div className={styles.control}>
            {selectedOptions.map((option) => (
              <span className={styles.tag} key={option.value}>
                <span className={styles.tagLabel}>{option.label}</span>
                <button
                  aria-label={`Quitar ${textOf(option)}`}
                  className={styles.tagRemove}
                  disabled={disabled}
                  onClick={() =>
                    setValues(values.filter((value) => value !== option.value))
                  }
                  type="button"
                >
                  ×
                </button>
              </span>
            ))}
            <button
              aria-controls={open ? `${listId}-listbox` : undefined}
              aria-expanded={open}
              aria-haspopup="listbox"
              aria-label={`${label}: ${summary}`}
              className={styles.trigger}
              disabled={disabled}
              onClick={() => setOpen((current) => !current)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault()
                  setOpen(true)
                }
              }}
              ref={triggerRef}
              type="button"
            >
              <span className={styles.summary}>{summary}</span>
              <span className={styles.chevron}>
                <ChevronIcon />
              </span>
            </button>
          </div>
          {name
            ? values.map((value) => (
                <input key={value} name={name} type="hidden" value={value} />
              ))
            : null}
        </div>

        {open && portalTarget
          ? createPortal(
              <div
                className={styles.panel}
                data-overlay-open="true"
                ref={panelRef}
                style={floating.styles}
              >
                {searchMode === 'local' ? (
                  <input
                    aria-controls={`${listId}-listbox`}
                    aria-label="Buscar opciones"
                    autoComplete="off"
                    className={styles.search}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Tab') {
                        close(false)
                      } else if (event.key === 'ArrowDown') {
                        event.preventDefault()
                        moveFocus(1)
                      } else if (event.key === 'ArrowUp') {
                        event.preventDefault()
                        moveFocus(-1)
                      }
                    }}
                    placeholder="Buscar opciones…"
                    type="search"
                    value={query}
                  />
                ) : null}
                <div
                  aria-label={label}
                  aria-multiselectable="true"
                  className={styles.list}
                  id={`${listId}-listbox`}
                  onKeyDown={onPanelKeyDown}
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
                        onClick={() => toggleValue(option)}
                        role="option"
                        tabIndex={-1}
                        type="button"
                      >
                        <span aria-hidden="true" className={styles.check}>
                          {isSelected ? <CheckIcon /> : null}
                        </span>
                        <span className={styles.optionLabel}>
                          {option.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
                {filtered.length === 0 ? (
                  <p className={styles.empty}>Sin resultados.</p>
                ) : null}
              </div>,
              portalTarget,
            )
          : null}
      </>
    )
  },
)
