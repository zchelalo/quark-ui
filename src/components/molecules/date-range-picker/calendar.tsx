import { type KeyboardEvent, useEffect, useRef } from 'react'
import styles from '@/components/molecules/date-range-picker/date-range-picker.module.css'
import type { DateRange } from '@/components/molecules/date-range-picker/types'
import { Select } from '@/components/molecules/select'
import {
  addDays,
  addMonths,
  dateKey,
  formatDateLong,
  isDisabled,
  monthGrid,
  monthName,
  monthYearLabel,
  sameDay,
  startOfDay,
  startOfMonth,
  weekdayLabels,
} from '@/lib/date-utils'

export interface DateRangePickerCalendarProps {
  dropdowns: 'both' | 'month' | 'year' | 'none'
  focusReady: boolean
  focusedDate: Date
  locale: string
  max?: Date
  min?: Date
  onChangeView: (date: Date) => void
  onFocusedDateChange: (date: Date) => void
  onSelect: (date: Date) => void
  panelContainer: HTMLElement | null
  selected: DateRange
  viewDate: Date
}

function clampToMonth(date: Date, viewDate: Date): Date {
  const daysInMonth = new Date(
    viewDate.getFullYear(),
    viewDate.getMonth() + 1,
    0,
  ).getDate()
  return new Date(
    viewDate.getFullYear(),
    viewDate.getMonth(),
    Math.min(date.getDate(), daysInMonth),
  )
}

function shiftMonth(date: Date, offset: number): Date {
  return clampToMonth(date, addMonths(date, offset))
}

function firstEnabledDay(
  viewDate: Date,
  min: Date | undefined,
  max: Date | undefined,
): Date {
  const days = new Date(
    viewDate.getFullYear(),
    viewDate.getMonth() + 1,
    0,
  ).getDate()
  for (let day = 1; day <= days; day += 1) {
    const candidate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day)
    if (!isDisabled(candidate, min, max)) {
      return candidate
    }
  }
  return startOfMonth(viewDate)
}

function monthHasEnabledDay(
  viewDate: Date,
  min: Date | undefined,
  max: Date | undefined,
): boolean {
  const days = new Date(
    viewDate.getFullYear(),
    viewDate.getMonth() + 1,
    0,
  ).getDate()
  for (let day = 1; day <= days; day += 1) {
    if (
      !isDisabled(
        new Date(viewDate.getFullYear(), viewDate.getMonth(), day),
        min,
        max,
      )
    ) {
      return true
    }
  }
  return false
}

export function DateRangePickerCalendar({
  dropdowns,
  focusReady,
  focusedDate,
  locale,
  max,
  min,
  onChangeView,
  onFocusedDateChange,
  onSelect,
  panelContainer,
  selected,
  viewDate,
}: DateRangePickerCalendarProps) {
  const gridRef = useRef<HTMLTableSectionElement>(null)
  const pendingFocus = useRef(true)

  useEffect(() => {
    if (!focusReady || !pendingFocus.current) {
      return
    }
    const button = gridRef.current?.querySelector<HTMLButtonElement>(
      `[data-date="${dateKey(focusedDate)}"]`,
    )
    button?.focus()
    pendingFocus.current = false
  }, [focusReady, focusedDate])

  const weekdays = weekdayLabels(locale)
  const days = monthGrid(viewDate)
  const weeks = Array.from({ length: 6 }, (_, index) =>
    days.slice(index * 7, index * 7 + 7),
  )
  const years =
    min !== undefined && max !== undefined
      ? Array.from(
          { length: max.getFullYear() - min.getFullYear() + 1 },
          (_, index) => min.getFullYear() + index,
        )
      : Array.from(
          { length: 201 },
          (_, index) => new Date().getFullYear() - 100 + index,
        )

  const moveFocus = (next: Date) => {
    if (isDisabled(next, min, max)) {
      return
    }
    pendingFocus.current = true
    if (
      next.getMonth() !== viewDate.getMonth() ||
      next.getFullYear() !== viewDate.getFullYear()
    ) {
      onChangeView(startOfMonth(next))
    }
    onFocusedDateChange(next)
  }

  const changeMonth = (month: number) => {
    const next = new Date(viewDate.getFullYear(), month, 1)
    const focused = firstEnabledDay(next, min, max)
    onChangeView(next)
    onFocusedDateChange(focused)
  }

  const changeYear = (year: number) => {
    const next = new Date(year, viewDate.getMonth(), 1)
    const focused = firstEnabledDay(next, min, max)
    onChangeView(next)
    onFocusedDateChange(focused)
  }

  const moveMonth = (offset: number) => {
    const next = addMonths(viewDate, offset)
    if (!monthHasEnabledDay(next, min, max)) {
      return
    }
    const focused = clampToMonth(focusedDate, next)
    onChangeView(next)
    onFocusedDateChange(
      isDisabled(focused, min, max) ? firstEnabledDay(next, min, max) : focused,
    )
  }

  const onGridKeyDown = (event: KeyboardEvent<HTMLTableSectionElement>) => {
    const { key } = event
    if (
      ![
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
        'PageUp',
        'PageDown',
      ].includes(key)
    ) {
      return
    }
    event.preventDefault()
    if (key === 'ArrowLeft') moveFocus(addDays(focusedDate, -1))
    else if (key === 'ArrowRight') moveFocus(addDays(focusedDate, 1))
    else if (key === 'ArrowUp') moveFocus(addDays(focusedDate, -7))
    else if (key === 'ArrowDown') moveFocus(addDays(focusedDate, 7))
    else if (key === 'Home')
      moveFocus(addDays(focusedDate, -((focusedDate.getDay() + 6) % 7)))
    else if (key === 'End')
      moveFocus(addDays(focusedDate, 6 - ((focusedDate.getDay() + 6) % 7)))
    else if (key === 'PageUp') moveFocus(shiftMonth(focusedDate, -1))
    else moveFocus(shiftMonth(focusedDate, 1))
  }

  const rangeStart = selected.start
    ? startOfDay(selected.start).getTime()
    : null
  const rangeEnd = selected.end ? startOfDay(selected.end).getTime() : null

  return (
    <>
      <div className={styles.header}>
        <button
          aria-label="Mes anterior"
          className={styles.navButton}
          disabled={!monthHasEnabledDay(addMonths(viewDate, -1), min, max)}
          onClick={() => moveMonth(-1)}
          type="button"
        >
          ‹
        </button>

        <div className={styles.heading}>
          {dropdowns === 'both' || dropdowns === 'month' ? (
            <Select
              aria-label="Mes"
              className={styles.headingSelect}
              controlSize="sm"
              onChange={(value) => changeMonth(Number(value))}
              options={Array.from({ length: 12 }, (_, month) => ({
                label: monthName(month, locale),
                value: String(month),
              }))}
              portalContainer={panelContainer}
              triggerClassName={styles.headingTrigger}
              value={String(viewDate.getMonth())}
            />
          ) : (
            <span className={styles.headingText}>
              {monthName(viewDate.getMonth(), locale)}
            </span>
          )}
          {dropdowns === 'both' || dropdowns === 'year' ? (
            <Select
              aria-label="Año"
              searchMode="local"
              searchBy="label"
              className={styles.headingSelect}
              controlSize="sm"
              onChange={(value) => changeYear(Number(value))}
              options={years.map((year) => ({
                label: String(year),
                value: String(year),
              }))}
              portalContainer={panelContainer}
              triggerClassName={styles.headingTrigger}
              value={String(viewDate.getFullYear())}
            />
          ) : (
            <span className={styles.headingText}>{viewDate.getFullYear()}</span>
          )}
        </div>

        <button
          aria-label="Mes siguiente"
          className={styles.navButton}
          disabled={!monthHasEnabledDay(addMonths(viewDate, 1), min, max)}
          onClick={() => moveMonth(1)}
          type="button"
        >
          ›
        </button>
      </div>

      <table
        aria-label={monthYearLabel(viewDate, locale)}
        className={styles.calendar}
      >
        <thead>
          <tr>
            {weekdays.map((weekday) => (
              <th key={weekday} scope="col">
                <abbr title={weekday}>{weekday.slice(0, 2)}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody onKeyDown={onGridKeyDown} ref={gridRef}>
          {weeks.map((week) => (
            <tr key={dateKey(week[0] ?? viewDate)}>
              {week.map((day) => {
                const disabled = isDisabled(day, min, max)
                const outside = day.getMonth() !== viewDate.getMonth()
                const value = day.getTime()
                const isStart = sameDay(day, selected.start)
                const isEnd = sameDay(day, selected.end)
                const inRange =
                  rangeStart !== null &&
                  rangeEnd !== null &&
                  value >= rangeStart &&
                  value <= rangeEnd
                return (
                  <td key={dateKey(day)}>
                    <button
                      aria-current={
                        sameDay(day, new Date()) ? 'date' : undefined
                      }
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
                      tabIndex={sameDay(day, focusedDate) ? 0 : -1}
                      type="button"
                    >
                      {day.getDate()}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
