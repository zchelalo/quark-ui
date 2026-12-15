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
import {
  defaultMultiSelectRemoveLabel,
  defaultMultiSelectSelectedLabel,
  getSummary,
} from '@/components/molecules/multi-select/multi-select-labels'
import { MultiSelectPanel } from '@/components/molecules/multi-select/multi-select-panel'
import { MultiSelectTags } from '@/components/molecules/multi-select/multi-select-tags'
import {
  getMultiSelectView,
  getRequiredDescription,
} from '@/components/molecules/multi-select/multi-select-utils'
import { ChevronIcon } from '@/components/molecules/select/select-icons'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { useComposedRef } from '@/lib/compose-refs'
import { cx } from '@/lib/cx'
import { usePortalTarget } from '@/lib/use-portal-target'

export interface MultiSelectOption {
  disabled?: boolean
  label: ReactNode
  textValue?: string
  value: string
}

export interface MultiSelectProps {
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  'aria-required'?: boolean | 'true' | 'false'
  className?: string
  defaultValue?: string[]
  disabled?: boolean
  emptyMessage?: string
  id?: string
  label: string
  name?: string
  onChange?: (values: string[]) => void
  options: MultiSelectOption[]
  placeholder?: string
  portalContainer?: HTMLElement | null
  removeLabel?: (optionLabel: string) => string
  searchBy?: 'label' | 'value' | 'both'
  searchLabel?: string
  searchMode?: 'none' | 'local'
  searchPlaceholder?: string
  selectedLabel?: (count: number) => string
  value?: string[]
}

export const MultiSelect = forwardRef<HTMLDivElement, MultiSelectProps>(
  function MultiSelect(
    {
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      className,
      defaultValue = [],
      disabled = false,
      emptyMessage = 'Sin resultados.',
      id,
      label,
      name,
      onChange,
      options,
      placeholder = 'Elige opciones',
      portalContainer,
      removeLabel = defaultMultiSelectRemoveLabel,
      searchBy = 'both',
      searchLabel = 'Buscar opciones',
      searchMode = 'none',
      searchPlaceholder = 'Buscar opciones…',
      selectedLabel = defaultMultiSelectSelectedLabel,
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
    const rootNodeRef = useComposedRef(rootRef, ref)
    const listId = useId()
    const requiredHintId = useId()
    const isRequired = ariaRequired === true || ariaRequired === 'true'
    const describedBy = getRequiredDescription(
      ariaDescribedBy,
      requiredHintId,
      isRequired,
    )
    const portalTarget = usePortalTarget(portalContainer)
    const panelOpen = open && !disabled

    const { filtered, selected, selectedOptions } = getMultiSelectView(
      options,
      values,
      query,
      searchMode,
      searchBy,
    )

    const floating = useFloatingPanel({
      open: panelOpen,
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

    const toggleValue = (option: MultiSelectOption) => {
      if (disabled || option.disabled) {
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
      if (restoreFocus && !triggerRef.current?.disabled) {
        triggerRef.current?.focus()
      }
    }, [])

    useEffect(() => {
      if (disabled && open) {
        setOpen(false)
        setQuery('')
      }
    }, [disabled, open])

    useEffect(() => {
      if (!panelOpen) {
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
    }, [close, panelOpen])

    useEffect(() => {
      if (!panelOpen || !floating.ready) {
        return
      }
      if (searchMode === 'local') {
        const search = panelRef.current?.querySelector<HTMLInputElement>(
          'input[type="search"]',
        )
        ;(search ?? listRef.current)?.focus()
        return
      }
      const first = panelRef.current?.querySelector<HTMLElement>(
        '[role="option"]:not([aria-disabled="true"])',
      )
      ;(first ?? listRef.current)?.focus()
    }, [floating.ready, panelOpen, searchMode])

    const summary = getSummary(
      selectedOptions.length,
      selectedLabel,
      placeholder,
    )

    return (
      <>
        <div
          className={cx(styles.root, className)}
          data-disabled={disabled ? 'true' : undefined}
          ref={rootNodeRef}
        >
          <div className={styles.control}>
            <MultiSelectTags
              disabled={disabled}
              onRemove={(value) =>
                setValues(values.filter((current) => current !== value))
              }
              options={selectedOptions}
              removeLabel={removeLabel}
            />
            <button
              aria-controls={panelOpen ? `${listId}-listbox` : undefined}
              aria-describedby={describedBy}
              aria-expanded={panelOpen}
              aria-haspopup="listbox"
              aria-invalid={ariaInvalid}
              aria-label={`${label}: ${summary}`}
              className={styles.trigger}
              disabled={disabled}
              id={id}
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
          {isRequired ? (
            <span className={styles.srOnly} id={requiredHintId}>
              Obligatorio
            </span>
          ) : null}
          {name
            ? values.map((value) => (
                <input key={value} name={name} type="hidden" value={value} />
              ))
            : null}
        </div>

        {panelOpen && portalTarget ? (
          <MultiSelectPanel
            emptyMessage={emptyMessage}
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
            searchLabel={searchLabel}
            searchMode={searchMode}
            searchPlaceholder={searchPlaceholder}
            selected={selected}
            triggerRef={triggerRef}
          />
        ) : null}
      </>
    )
  },
)
