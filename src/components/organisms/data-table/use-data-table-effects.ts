import type { SortingState } from '@tanstack/react-table'
import type { RefObject } from 'react'
import { useEffect } from 'react'
import type { DataTableMode } from '@/components/organisms/data-table/data-table-types'

interface DataTableEffectsOptions {
  clientPageCount: number
  filterValue: string
  internalPagination: { pageIndex: number; pageSize: number }
  mode: DataTableMode
  paginationState: { pageIndex: number; pageSize: number }
  scrollRef: RefObject<HTMLElement | null>
  setInternalPagination: React.Dispatch<
    React.SetStateAction<{ pageIndex: number; pageSize: number }>
  >
  sortingState: SortingState
}

export function useDataTableEffects({
  clientPageCount,
  filterValue,
  internalPagination,
  mode,
  paginationState,
  scrollRef,
  setInternalPagination,
  sortingState,
}: DataTableEffectsOptions): void {
  // A new filter starts at the first page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it only resets pagination.
  useEffect(() => {
    if (mode === 'client') {
      setInternalPagination((current) =>
        current.pageIndex === 0 ? current : { ...current, pageIndex: 0 },
      )
    }
  }, [filterValue, mode])

  useEffect(() => {
    if (mode !== 'client') {
      return
    }
    const lastPage = Math.max(0, clientPageCount - 1)
    if (internalPagination.pageIndex > lastPage) {
      setInternalPagination((current) => ({
        ...current,
        pageIndex: lastPage,
      }))
    }
  }, [
    mode,
    clientPageCount,
    internalPagination.pageIndex,
    setInternalPagination,
  ])

  // Reset the scroll position when the visible page, sort or filter changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset on view changes.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0
    }
  }, [
    filterValue,
    paginationState.pageIndex,
    paginationState.pageSize,
    sortingState,
  ])
}
