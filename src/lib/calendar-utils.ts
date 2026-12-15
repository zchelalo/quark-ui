import { addMonths, isDisabled, startOfMonth } from '@/lib/date-utils'

export function clampToMonth(date: Date, viewDate: Date): Date {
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

export function shiftMonth(date: Date, offset: number): Date {
  return clampToMonth(date, addMonths(date, offset))
}

export function firstEnabledDay(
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

export function monthHasEnabledDay(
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

export function closestEnabledMonth(
  year: number,
  preferredMonth: number,
  min: Date | undefined,
  max: Date | undefined,
): number | undefined {
  let best: number | undefined
  for (let month = 0; month < 12; month += 1) {
    if (!monthHasEnabledDay(new Date(year, month, 1), min, max)) {
      continue
    }
    if (
      best === undefined ||
      Math.abs(month - preferredMonth) < Math.abs(best - preferredMonth)
    ) {
      best = month
    }
  }
  return best
}
