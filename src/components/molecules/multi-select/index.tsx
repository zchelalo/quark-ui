import {
  forwardRef,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import styles from '@/components/molecules/multi-select/multi-select.module.css'
import { ChevronIcon } from '@/components/molecules/multi-select/multi-select-icons'
import { MultiSelectPanel } from '@/components/molecules/multi-select/multi-select-panel'
import {
  filterMultiSelectOptions,
  textOf,
} from '@/components/molecules/multi-select/multi-select-utils'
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
    const filtered = filterMultiSelectOptions(
      options,
      query,
      searchMode,
      searchBy,
    )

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

        {open && portalTarget ? (
          <MultiSelectPanel
            filtered={filtered}
            label={label}
            listId={listId}
            listRef={listRef}
            onClose={close}
            onQueryChange={setQuery}
            onToggle={toggleValue}
            panelRef={panelRef}
            panelStyle={floating.styles}
            portalTarget={portalTarget}
            query={query}
            searchMode={searchMode}
            selected={selected}
          />
        ) : null}
      </>
    )
  },
)
