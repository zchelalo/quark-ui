import { useVirtualizer } from '@tanstack/react-virtual'
import type { RefObject } from 'react'

export const MIN_VIRTUALIZED_ROWS = 50

export function useDataTableVirtualizer({
  enabled,
  estimateRowHeight,
  getItemKey,
  rowCount,
  scrollRef,
}: {
  enabled: boolean
  estimateRowHeight: number
  getItemKey: (index: number) => string | number
  rowCount: number
  scrollRef: RefObject<HTMLDivElement | null>
}) {
  return useVirtualizer<HTMLDivElement, HTMLTableRowElement>({
    count: enabled ? rowCount : 0,
    enabled,
    estimateSize: () => estimateRowHeight,
    getItemKey,
    getScrollElement: () => scrollRef.current,
    overscan: 6,
  })
}
