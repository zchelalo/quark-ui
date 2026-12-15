import { useVirtualizer } from '@tanstack/react-virtual'
import type { KeyboardEvent, RefObject } from 'react'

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
  scrollRef: RefObject<HTMLElement | null>
}) {
  return useVirtualizer<HTMLElement, HTMLTableRowElement>({
    count: enabled ? rowCount : 0,
    enabled,
    estimateSize: () => estimateRowHeight,
    getItemKey,
    getScrollElement: () => scrollRef.current,
    overscan: 6,
  })
}

export function handleVirtualizedScrollKey(
  event: KeyboardEvent<HTMLElement>,
  scroller: HTMLElement | null,
  active: boolean,
): void {
  if (!active || scroller === null || event.target !== event.currentTarget) {
    return
  }
  if (event.key === 'End') {
    event.preventDefault()
    scroller.scrollTop = scroller.scrollHeight
  } else if (event.key === 'Home') {
    event.preventDefault()
    scroller.scrollTop = 0
  }
}

export function createScrollKeyHandler(
  scrollRef: RefObject<HTMLElement | null>,
  active: boolean,
) {
  return (event: KeyboardEvent<HTMLElement>) => {
    handleVirtualizedScrollKey(event, scrollRef.current, active)
  }
}
