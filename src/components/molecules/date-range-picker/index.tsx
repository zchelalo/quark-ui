import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { DateRangePickerPanel } from '@/components/molecules/date-range-picker/date-range-panel'
import styles from '@/components/molecules/date-range-picker/date-range-picker.module.css'
import { DateRangeTrigger } from '@/components/molecules/date-range-picker/date-range-trigger'
import { formatRange } from '@/components/molecules/date-range-picker/date-range-utils'
import type { DateRange } from '@/components/molecules/date-range-picker/types'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { useComposedRef } from '@/lib/compose-refs'
import { cx } from '@/lib/cx'
import {
  clampDate,
  formatDate,
  startOfDay,
  startOfMonth,
} from '@/lib/date-utils'
import { usePortalTarget } from '@/lib/use-portal-target'

export interface DateRangeHintState {
  end: string | null
  start: string | null
}

export interface DateRangePickerProps {
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  'aria-required'?: boolean | 'true' | 'false'
  className?: string
  clearLabel?: string
  defaultValue?: DateRange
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
  onChange?: (range: DateRange) => void
  placeholder?: string
  portalContainer?: HTMLElement | null
  previousMonthLabel?: string
  rangeHint?: (state: DateRangeHintState) => string
  value?: DateRange
  yearLabel?: string
}

function defaultRangeHint(state: DateRangeHintState): string {
  if (state.start === null) {
    return 'Elige la fecha de inicio.'
  }
  if (state.end === null) {
    return 'Elige la fecha de fin.'
  }
  return `${state.start} – ${state.end}`
}

export const DateRangePicker = forwardRef<
  HTMLButtonElement,
  DateRangePickerProps
>(function DateRangePicker(
  {
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    className,
    clearLabel = 'Limpiar',
    defaultValue = { start: null, end: null },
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
    placeholder = 'Selecciona un rango',
    portalContainer,
    previousMonthLabel = 'Mes anterior',
    rangeHint = defaultRangeHint,
    value: controlledValue,
    yearLabel = 'Año',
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
    const anchor = selected.start ?? selected.end ?? new Date()
    const initial = clampDate(anchor, min, max)
    setViewDate(startOfMonth(initial))
    setFocusedDate(initial)
    setOpen(true)
  }

  const updateRange = (next: DateRange) => {
    if (disabled) {
      return
    }
    if (!controlled) {
      setInternalRange(next)
    }
    onChange?.(next)
  }

  const selectDate = (date: Date) => {
    if (disabled) {
      return
    }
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
    if (disabled) {
      return
    }
    updateRange({ start: null, end: null })
  }

  const display = formatRange(selected, locale, placeholder)
  const hint = rangeHint({
    start: selected.start ? formatDate(selected.start, locale) : null,
    end: selected.end ? formatDate(selected.end, locale) : null,
  })

  return (
    <>
      <div className={cx(styles.root, className)} ref={rootRef}>
        <DateRangeTrigger
          ariaDescribedBy={describedBy}
          ariaInvalid={ariaInvalid}
          disabled={disabled}
          display={display}
          id={id}
          isRequired={isRequired}
          label={label}
          name={name}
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
          panelId={panelId}
          panelOpen={panelOpen}
          requiredHintId={requiredHintId}
          selected={selected}
          triggerRef={triggerNodeRef}
        />
      </div>

      {panelOpen && portalTarget ? (
        <DateRangePickerPanel
          clearLabel={clearLabel}
          dropdowns={dropdowns}
          focusReady={floating.ready}
          focusedDate={focusedDate}
          hint={hint}
          label={label}
          locale={locale}
          max={max}
          min={min}
          monthLabel={monthLabel}
          nextMonthLabel={nextMonthLabel}
          onChangeView={setViewDate}
          onClear={clearRange}
          onFocusedDateChange={setFocusedDate}
          onSelect={selectDate}
          panelContainer={panelNode}
          panelId={panelId}
          panelRef={setPanelRef}
          panelStyle={floating.styles}
          portalTarget={portalTarget}
          previousMonthLabel={previousMonthLabel}
          selected={selected}
          viewDate={viewDate}
          yearLabel={yearLabel}
        />
      ) : null}
    </>
  )
})
