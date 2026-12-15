import { DateCalendarFrame } from '@/components/molecules/date-picker/date-calendar-frame'
import styles from '@/components/molecules/date-picker/date-picker.module.css'
import { dateKey, formatDateLong, sameDay, startOfDay } from '@/lib/date-utils'

export interface DatePickerCalendarProps {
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
  selected: Date | null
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

export function DatePickerCalendar({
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
}: DatePickerCalendarProps) {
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
      renderDay={(day, { disabled, focused, outside }) => (
        <button
          aria-current={sameDay(day, new Date()) ? 'date' : undefined}
          aria-label={formatDateLong(day, locale)}
          aria-pressed={sameDay(day, selected)}
          className={styles.day}
          data-date={dateKey(day)}
          data-outside={outside ? 'true' : undefined}
          disabled={disabled}
          onClick={() => onSelect(startOfDay(day))}
          onFocus={() => onFocusedDateChange(startOfDay(day))}
          tabIndex={focused ? 0 : -1}
          type="button"
        >
          {day.getDate()}
        </button>
      )}
      viewDate={viewDate}
      yearLabel={yearLabel}
    />
  )
}
