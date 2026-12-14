import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { DateRangePickerCalendar } from '@/components/molecules/date-range-picker/calendar'
import styles from '@/components/molecules/date-range-picker/date-range-picker.module.css'
import type { DateRange } from '@/components/molecules/date-range-picker/types'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { cx } from '@/lib/cx'
import { dateKey, formatDate, startOfDay, startOfMonth } from '@/lib/date-utils'
import { useOverlayLayer } from '@/lib/overlay-layer-context'

export interface DateRangePickerProps {
  className?: string
  defaultValue?: DateRange
  disabled?: boolean
  dropdowns?: 'both' | 'month' | 'year' | 'none'
  id?: string
  label: string
  locale?: string
  max?: Date
  min?: Date
  name?: string
  onChange?: (range: DateRange) => void
  placeholder?: string
  portalContainer?: HTMLElement | null
  value?: DateRange
}

function clampDate(date: Date, min?: Date, max?: Date): Date {
  const value = startOfDay(date)
  if (min && value.getTime() < startOfDay(min).getTime()) {
    return startOfDay(min)
  }
  if (max && value.getTime() > startOfDay(max).getTime()) {
    return startOfDay(max)
  }
  return value
}

function formatRange(range: DateRange, locale: string, placeholder: string) {
  if (range.start === null && range.end === null) {
    return placeholder
  }
  if (range.start !== null && range.end !== null) {
    return `${formatDate(range.start, locale)} – ${formatDate(range.end, locale)}`
  }
  if (range.start !== null) {
    return `${formatDate(range.start, locale)} – …`
  }
  return `… – ${formatDate(range.end as Date, locale)}`
}

export const DateRangePicker = forwardRef<
  HTMLButtonElement,
  DateRangePickerProps
>(function DateRangePicker(
  {
    className,
    defaultValue = { start: null, end: null },
    disabled = false,
    dropdowns = 'both',
    id,
    label,
    locale = 'es-ES',
    max,
    min,
    name,
    onChange,
    placeholder = 'Selecciona un rango',
    portalContainer,
    value: controlledValue,
  },
  ref,
) {
  const [internalRange, setInternalRange] = useState<DateRange>(defaultValue)
  const controlled = controlledValue !== undefined
  const selected = controlled ? controlledValue : internalRange
  const [open, setOpen] = useState(false)
  const [viewDate, setViewDate] = useState<Date>(() =>
    startOfMonth(
      selected.start ?? selected.end ?? clampDate(new Date(), min, max),
    ),
  )
  const [focusedDate, setFocusedDate] = useState<Date>(
    () => selected.start ?? selected.end ?? clampDate(new Date(), min, max),
  )
  const [panelNode, setPanelNode] = useState<HTMLDivElement | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const overlayTarget = useOverlayLayer(portalContainer)
  const portalTarget =
    overlayTarget ?? (typeof document === 'undefined' ? null : document.body)

  const floating = useFloatingPanel({
    open,
    triggerRef,
    panelRef,
    position: 'below',
    maxHeight: 420,
  })

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false)
    if (restoreFocus) {
      triggerRef.current?.focus()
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
  }, [close, open])

  const openCalendar = () => {
    const anchor = selected.start ?? selected.end ?? new Date()
    const initial = clampDate(anchor, min, max)
    setViewDate(startOfMonth(initial))
    setFocusedDate(initial)
    setOpen(true)
  }

  const updateRange = (next: DateRange) => {
    if (!controlled) {
      setInternalRange(next)
    }
    onChange?.(next)
  }

  const selectDate = (date: Date) => {
    const day = startOfDay(date)
    let next: DateRange
    if (selected.start === null || selected.end !== null) {
      next = { start: day, end: null }
    } else if (day.getTime() >= startOfDay(selected.start).getTime()) {
      next = { start: selected.start, end: day }
    } else {
      next = { start: day, end: selected.start }
    }
    updateRange(next)
    if (next.end !== null) {
      close(true)
    }
  }

  const clearRange = () => {
    updateRange({ start: null, end: null })
  }

  const display = formatRange(selected, locale, placeholder)
  const hint =
    selected.start === null
      ? 'Elige la fecha de inicio.'
      : selected.end === null
        ? 'Elige la fecha de fin.'
        : `${formatDate(selected.start, locale)} – ${formatDate(selected.end, locale)}`

  return (
    <>
      <div className={cx(styles.root, className)} ref={rootRef}>
        <button
          {...(id ? { id } : {})}
          ref={(node) => {
            triggerRef.current = node
            if (typeof ref === 'function') {
              ref(node)
            } else if (ref) {
              ref.current = node
            }
          }}
          aria-controls={open ? panelId : undefined}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={`${label}: ${display}`}
          className={styles.trigger}
          disabled={disabled}
          onClick={() => (open ? close(false) : openCalendar())}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && open) {
              event.preventDefault()
              close(true)
            } else if (event.key === 'ArrowDown' && !open) {
              event.preventDefault()
              openCalendar()
            }
          }}
          type="button"
        >
          <span
            className={
              selected.start || selected.end ? styles.value : styles.placeholder
            }
          >
            {display}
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
        {name ? (
          <>
            <input
              name={`${name}-start`}
              type="hidden"
              value={selected.start ? dateKey(selected.start) : ''}
            />
            <input
              name={`${name}-end`}
              type="hidden"
              value={selected.end ? dateKey(selected.end) : ''}
            />
          </>
        ) : null}
      </div>

      {open && portalTarget
        ? createPortal(
            <div
              aria-label={label}
              className={styles.panel}
              data-overlay-open="true"
              id={panelId}
              ref={(node) => {
                panelRef.current = node
                setPanelNode(node)
              }}
              role="dialog"
              style={floating.styles}
            >
              <DateRangePickerCalendar
                dropdowns={dropdowns}
                focusReady={floating.ready}
                focusedDate={focusedDate}
                locale={locale}
                max={max}
                min={min}
                onChangeView={setViewDate}
                onFocusedDateChange={setFocusedDate}
                onSelect={selectDate}
                panelContainer={panelNode}
                selected={selected}
                viewDate={viewDate}
              />
              <div className={styles.footer}>
                <span className={styles.hint}>{hint}</span>
                {selected.start !== null || selected.end !== null ? (
                  <button
                    className={styles.clearButton}
                    onClick={clearRange}
                    type="button"
                  >
                    Limpiar
                  </button>
                ) : null}
              </div>
            </div>,
            portalTarget,
          )
        : null}
    </>
  )
})
