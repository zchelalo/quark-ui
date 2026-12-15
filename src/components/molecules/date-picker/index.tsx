import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { DatePickerCalendar } from '@/components/molecules/date-picker/calendar'
import styles from '@/components/molecules/date-picker/date-picker.module.css'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { useComposedRef } from '@/lib/compose-refs'
import { cx } from '@/lib/cx'
import { clampDate, dateKey, formatDate, startOfMonth } from '@/lib/date-utils'
import { usePortalTarget } from '@/lib/use-portal-target'

export interface DatePickerProps {
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  'aria-required'?: boolean | 'true' | 'false'
  className?: string
  defaultValue?: Date | null
  disabled?: boolean
  dropdowns?: 'both' | 'month' | 'year' | 'none'
  id?: string
  label: string
  locale?: string
  max?: Date
  min?: Date
  monthLabel?: string
  name?: string
  nextMonthLabel?: string
  onChange?: (date: Date | null) => void
  placeholder?: string
  portalContainer?: HTMLElement | null
  previousMonthLabel?: string
  value?: Date | null
  yearLabel?: string
}

export const DatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(
  function DatePicker(
    {
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      className,
      defaultValue = null,
      disabled = false,
      dropdowns = 'both',
      id,
      label,
      locale = 'es-ES',
      max,
      min,
      monthLabel = 'Mes',
      name,
      nextMonthLabel = 'Mes siguiente',
      onChange,
      placeholder = 'Selecciona una fecha',
      portalContainer,
      previousMonthLabel = 'Mes anterior',
      value: controlledValue,
      yearLabel = 'Año',
    },
    ref,
  ) {
    const [internalValue, setInternalValue] = useState<Date | null>(
      defaultValue,
    )
    const controlled = controlledValue !== undefined
    const selected = controlled ? controlledValue : internalValue
    const [open, setOpen] = useState(false)
    const [viewDate, setViewDate] = useState<Date>(() =>
      startOfMonth(selected ?? clampDate(new Date(), min, max)),
    )
    const [focusedDate, setFocusedDate] = useState<Date>(
      () => selected ?? clampDate(new Date(), min, max),
    )
    const [panelNode, setPanelNode] = useState<HTMLDivElement | null>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const triggerNodeRef = useComposedRef(triggerRef, ref)
    const setPanelRef = useCallback((node: HTMLDivElement | null) => {
      panelRef.current = node
      setPanelNode(node)
    }, [])
    const panelId = useId()
    const requiredHintId = useId()
    const isRequired = ariaRequired === true || ariaRequired === 'true'
    const describedBy =
      [ariaDescribedBy, isRequired ? requiredHintId : undefined]
        .filter(Boolean)
        .join(' ') || undefined
    const portalTarget = usePortalTarget(portalContainer)
    const panelOpen = open && !disabled

    const floating = useFloatingPanel({
      open: panelOpen,
      triggerRef,
      panelRef,
      position: 'below',
      maxHeight: 420,
    })

    const close = useCallback((restoreFocus: boolean) => {
      setOpen(false)
      if (restoreFocus && !triggerRef.current?.disabled) {
        triggerRef.current?.focus()
      }
    }, [])

    useEffect(() => {
      if (disabled && open) {
        setOpen(false)
      }
    }, [disabled, open])

    useEffect(() => {
      if (!panelOpen) {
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
        if (panelRef.current?.querySelector('[role="listbox"]')) {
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

    const openCalendar = () => {
      const initial = clampDate(selected ?? new Date(), min, max)
      setViewDate(startOfMonth(initial))
      setFocusedDate(initial)
      setOpen(true)
    }

    const selectDate = (date: Date) => {
      if (disabled) {
        return
      }
      if (!controlled) {
        setInternalValue(date)
      }
      onChange?.(date)
      close(true)
    }

    const hiddenValue = selected ? dateKey(selected) : ''

    return (
      <>
        <div className={cx(styles.root, className)} ref={rootRef}>
          <button
            {...(id ? { id } : {})}
            ref={triggerNodeRef}
            aria-controls={panelOpen ? panelId : undefined}
            aria-describedby={describedBy}
            aria-expanded={panelOpen}
            aria-haspopup="dialog"
            aria-invalid={ariaInvalid}
            aria-label={`${label}: ${
              selected ? formatDate(selected, locale) : placeholder
            }`}
            className={styles.trigger}
            disabled={disabled}
            onClick={() => (panelOpen ? close(false) : openCalendar())}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && panelOpen) {
                event.preventDefault()
                close(true)
              } else if (event.key === 'ArrowDown' && !panelOpen) {
                event.preventDefault()
                openCalendar()
              }
            }}
            type="button"
          >
            <span className={selected ? styles.value : styles.placeholder}>
              {selected ? formatDate(selected, locale) : placeholder}
            </span>
            <span aria-hidden="true" className={styles.chevron}>
              <svg
                fill="none"
                focusable="false"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <title>Mostrar calendario</title>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </button>
          {isRequired ? (
            <span className={styles.srOnly} id={requiredHintId}>
              Obligatorio
            </span>
          ) : null}
          {name ? (
            <input name={name} type="hidden" value={hiddenValue} />
          ) : null}
        </div>

        {panelOpen && portalTarget
          ? createPortal(
              <div
                aria-label={label}
                className={styles.panel}
                data-overlay-open="true"
                id={panelId}
                ref={setPanelRef}
                role="dialog"
                style={floating.styles}
              >
                <DatePickerCalendar
                  dropdowns={dropdowns}
                  focusReady={floating.ready}
                  focusedDate={focusedDate}
                  locale={locale}
                  max={max}
                  min={min}
                  monthLabel={monthLabel}
                  nextMonthLabel={nextMonthLabel}
                  onChangeView={setViewDate}
                  onFocusedDateChange={setFocusedDate}
                  onSelect={selectDate}
                  panelContainer={panelNode}
                  previousMonthLabel={previousMonthLabel}
                  selected={selected}
                  viewDate={viewDate}
                  yearLabel={yearLabel}
                />
              </div>,
              portalTarget,
            )
          : null}
      </>
    )
  },
)
