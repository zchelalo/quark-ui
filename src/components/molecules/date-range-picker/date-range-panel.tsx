import type { CSSProperties, Ref } from 'react'
import { createPortal } from 'react-dom'
import { DateRangePickerCalendar } from '@/components/molecules/date-range-picker/calendar'
import styles from '@/components/molecules/date-range-picker/date-range-picker.module.css'
import type { DateRange } from '@/components/molecules/date-range-picker/types'

export interface DateRangePickerPanelProps {
  clearLabel: string
  dropdowns: 'both' | 'month' | 'year' | 'none'
  focusReady: boolean
  focusedDate: Date
  hint: string
  label: string
  locale: string
  max?: Date
  min?: Date
  monthLabel: string
  nextMonthLabel: string
  onChangeView: (date: Date) => void
  onClear: () => void
  onFocusedDateChange: (date: Date) => void
  onSelect: (date: Date) => void
  panelContainer: HTMLElement | null
  panelId: string
  panelRef: Ref<HTMLDivElement>
  panelStyle: CSSProperties
  portalTarget: Element | DocumentFragment
  previousMonthLabel: string
  selected: DateRange
  viewDate: Date
  yearLabel: string
}

export function DateRangePickerPanel({
  clearLabel,
  dropdowns,
  focusReady,
  focusedDate,
  hint,
  label,
  locale,
  max,
  min,
  monthLabel,
  nextMonthLabel,
  onChangeView,
  onClear,
  onFocusedDateChange,
  onSelect,
  panelContainer,
  panelId,
  panelRef,
  panelStyle,
  portalTarget,
  previousMonthLabel,
  selected,
  viewDate,
  yearLabel,
}: DateRangePickerPanelProps) {
  return createPortal(
    <div
      aria-label={label}
      className={styles.panel}
      data-overlay-open="true"
      id={panelId}
      ref={panelRef}
      role="dialog"
      style={panelStyle}
    >
      <DateRangePickerCalendar
        dropdowns={dropdowns}
        focusReady={focusReady}
        focusedDate={focusedDate}
        locale={locale}
        max={max}
        min={min}
        monthLabel={monthLabel}
        nextMonthLabel={nextMonthLabel}
        onChangeView={onChangeView}
        onFocusedDateChange={onFocusedDateChange}
        onSelect={onSelect}
        panelContainer={panelContainer}
        previousMonthLabel={previousMonthLabel}
        selected={selected}
        viewDate={viewDate}
        yearLabel={yearLabel}
      />
      <div className={styles.footer}>
        <span className={styles.hint}>{hint}</span>
        {selected.start !== null || selected.end !== null ? (
          <button
            className={styles.clearButton}
            onClick={onClear}
            type="button"
          >
            {clearLabel}
          </button>
        ) : null}
      </div>
    </div>,
    portalTarget,
  )
}
