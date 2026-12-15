import type { DateRange } from '@/components/molecules/date-range-picker/types'
import { formatDate } from '@/lib/date-utils'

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
