import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react'
import { Select } from '@/components/molecules/select'
import {
  clampToMonth,
  closestEnabledMonth,
  firstEnabledDay,
  monthHasEnabledDay,
  shiftMonth,
} from '@/lib/calendar-utils'
import {
  addDays,
  addMonths,
  clampDate,
  dateKey,
  isDisabled,
  monthGrid,
  monthName,
  monthYearLabel,
  sameDay,
  startOfMonth,
  weekdayLabels,
} from '@/lib/date-utils'

export interface DateCalendarClassNames {
  calendar: string
  header: string
  heading: string
  headingSelect: string
  headingText: string
  headingTrigger: string
  navButton: string
}

export interface DateCalendarDayState {
  disabled: boolean
  focused: boolean
  outside: boolean
}

export interface DateCalendarFrameProps {
  classNames: DateCalendarClassNames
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
  panelContainer: HTMLElement | null
  previousMonthLabel: string
  renderDay: (day: Date, state: DateCalendarDayState) => ReactNode
  viewDate: Date
  yearLabel: string
}

export function DateCalendarFrame({
  classNames,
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
  panelContainer,
  previousMonthLabel,
  renderDay,
  viewDate,
  yearLabel,
}: DateCalendarFrameProps) {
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
  const referenceYear = clampDate(new Date(), min, max).getFullYear()
  const startYear = min
    ? min.getFullYear()
    : Math.min(referenceYear - 100, viewDate.getFullYear())
  const endYear = max
    ? max.getFullYear()
    : Math.max(referenceYear + 100, viewDate.getFullYear())
  const years = Array.from(
    { length: Math.max(1, endYear - startYear + 1) },
    (_, index) => startYear + index,
  )
  const monthOptions = Array.from({ length: 12 }, (_, month) => ({
    label: monthName(month, locale),
    value: String(month),
    disabled: !monthHasEnabledDay(
      new Date(viewDate.getFullYear(), month, 1),
      min,
      max,
    ),
  }))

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
    if (!monthHasEnabledDay(next, min, max)) {
      return
    }
    const focused = firstEnabledDay(next, min, max)
    onChangeView(next)
    onFocusedDateChange(focused)
  }

  const changeYear = (year: number) => {
    if (
      (min !== undefined && year < min.getFullYear()) ||
      (max !== undefined && year > max.getFullYear())
    ) {
      return
    }
    const month = closestEnabledMonth(year, viewDate.getMonth(), min, max)
    if (month === undefined) {
      return
    }
    const next = new Date(year, month, 1)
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

  return (
    <>
      <div className={classNames.header}>
        <button
          aria-label={previousMonthLabel}
          className={classNames.navButton}
          disabled={!monthHasEnabledDay(addMonths(viewDate, -1), min, max)}
          onClick={() => moveMonth(-1)}
          type="button"
        >
          ‹
        </button>

        <div className={classNames.heading}>
          {dropdowns === 'both' || dropdowns === 'month' ? (
            <Select
              aria-label={monthLabel}
              className={classNames.headingSelect}
              controlSize="sm"
              onChange={(value) => changeMonth(Number(value))}
              options={monthOptions}
              portalContainer={panelContainer}
              triggerClassName={classNames.headingTrigger}
              value={String(viewDate.getMonth())}
            />
          ) : (
            <span className={classNames.headingText}>
              {monthName(viewDate.getMonth(), locale)}
            </span>
          )}
          {dropdowns === 'both' || dropdowns === 'year' ? (
            <Select
              aria-label={yearLabel}
              searchMode="local"
              searchBy="label"
              className={classNames.headingSelect}
              controlSize="sm"
              onChange={(value) => changeYear(Number(value))}
              options={years.map((year) => ({
                label: String(year),
                value: String(year),
              }))}
              portalContainer={panelContainer}
              triggerClassName={classNames.headingTrigger}
              value={String(viewDate.getFullYear())}
            />
          ) : (
            <span className={classNames.headingText}>
              {viewDate.getFullYear()}
            </span>
          )}
        </div>

        <button
          aria-label={nextMonthLabel}
          className={classNames.navButton}
          disabled={!monthHasEnabledDay(addMonths(viewDate, 1), min, max)}
          onClick={() => moveMonth(1)}
          type="button"
        >
          ›
        </button>
      </div>

      <table
        aria-label={monthYearLabel(viewDate, locale)}
        className={classNames.calendar}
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
              {week.map((day) => (
                <td key={dateKey(day)}>
                  {renderDay(day, {
                    disabled: isDisabled(day, min, max),
                    focused: sameDay(day, focusedDate),
                    outside: day.getMonth() !== viewDate.getMonth(),
                  })}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
