import { DateCalendarFrame } from '@/components/molecules/date-picker/date-calendar-frame'
import styles from '@/components/molecules/date-range-picker/date-range-picker.module.css'
import type { DateRange } from '@/components/molecules/date-range-picker/types'
import { dateKey, formatDateLong, sameDay, startOfDay } from '@/lib/date-utils'

export interface DateRangePickerCalendarProps {
  dropdowns: 'both' | 'month' | 'year' | 'none'
  focusReady: boolean
  focusedDate: Date
  locale: string
  max?: Date
  min?: Date
  monthLabel: string
  nextMonthLabel: string
  onChangeView: (date: Date) => void
  onFocusedDateChange: (date: Date) => void
  onSelect: (date: Date) => void
  panelContainer: HTMLElement | null
  previousMonthLabel: string
  selected: DateRange
  viewDate: Date
  yearLabel: string
}

const classNames = {
  calendar: styles.calendar,
  header: styles.header,
  heading: styles.heading,
  headingSelect: styles.headingSelect,
  headingText: styles.headingText,
  headingTrigger: styles.headingTrigger,
  navButton: styles.navButton,
}

export function DateRangePickerCalendar({
  dropdowns,
  focusReady,
  focusedDate,
  locale,
  max,
  min,
  monthLabel,
  nextMonthLabel,
  onChangeView,
  onFocusedDateChange,
  onSelect,
  panelContainer,
  previousMonthLabel,
  selected,
  viewDate,
  yearLabel,
}: DateRangePickerCalendarProps) {
  const rangeStart = selected.start
    ? startOfDay(selected.start).getTime()
    : null
  const rangeEnd = selected.end ? startOfDay(selected.end).getTime() : null

  return (
    <DateCalendarFrame
      classNames={classNames}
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
      panelContainer={panelContainer}
      previousMonthLabel={previousMonthLabel}
      renderDay={(day, { disabled, focused, outside }) => {
        const value = day.getTime()
        const isStart = sameDay(day, selected.start)
        const isEnd = sameDay(day, selected.end)
        const inRange =
          rangeStart !== null &&
          rangeEnd !== null &&
          value >= rangeStart &&
          value <= rangeEnd

        return (
          <button
            aria-current={sameDay(day, new Date()) ? 'date' : undefined}
            aria-label={formatDateLong(day, locale)}
            aria-pressed={isStart || isEnd}
            className={styles.day}
            data-date={dateKey(day)}
            data-in-range={inRange ? 'true' : undefined}
            data-outside={outside ? 'true' : undefined}
            data-range-end={isEnd ? 'true' : undefined}
            data-range-start={isStart ? 'true' : undefined}
            disabled={disabled}
            onClick={() => onSelect(startOfDay(day))}
            onFocus={() => onFocusedDateChange(startOfDay(day))}
            tabIndex={focused ? 0 : -1}
            type="button"
          >
            {day.getDate()}
          </button>
        )
      }}
      viewDate={viewDate}
      yearLabel={yearLabel}
    />
  )
}
