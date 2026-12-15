export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

export function clampDate(date: Date, min?: Date, max?: Date): Date {
  const value = startOfDay(date)
  if (min && value.getTime() < startOfDay(min).getTime()) {
    return startOfDay(min)
  }
  if (max && value.getTime() > startOfDay(max).getTime()) {
    return startOfDay(max)
  }
  return value
}

export function sameDay(
  a: Date | null | undefined,
  b: Date | null | undefined,
): boolean {
  if (!a || !b) {
    return false
  }
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function dateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isDisabled(
  date: Date,
  min: Date | undefined,
  max: Date | undefined,
): boolean {
  const value = startOfDay(date).getTime()
  return (
    (min !== undefined && value < startOfDay(min).getTime()) ||
    (max !== undefined && value > startOfDay(max).getTime())
  )
}

export function monthGrid(viewDate: Date, weekStartsOn = 1): Date[] {
  const first = startOfMonth(viewDate)
  const offset = (first.getDay() - weekStartsOn + 7) % 7
  const start = addDays(first, -offset)
  return Array.from({ length: 42 }, (_, index) => addDays(start, index))
}

export function weekdayLabels(locale: string, weekStartsOn = 1): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' })
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2024, 0, 7 + ((index + weekStartsOn) % 7))
    return formatter.format(date)
  })
}

export function monthName(month: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, { month: 'long' }).format(
    new Date(2024, month, 1),
  )
}

export function monthYearLabel(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function formatDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
}

export function formatDateLong(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date)
}
