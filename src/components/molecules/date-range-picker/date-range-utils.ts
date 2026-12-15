import type { DateRange } from '@/components/molecules/date-range-picker/types'
import { formatDate, startOfDay } from '@/lib/date-utils'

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

export function formatRange(
  range: DateRange,
  locale: string,
  placeholder: string,
) {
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
