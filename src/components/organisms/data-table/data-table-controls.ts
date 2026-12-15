import type { OnChangeFn, SortingState } from '@tanstack/react-table'
import type {
  DataTableMode,
  DataTableToolbarSearch,
} from '@/components/organisms/data-table/data-table-types'

export function getSearchConfig(
  mode: DataTableMode,
  search: DataTableToolbarSearch | undefined,
  globalFilter: string | undefined,
  onGlobalFilterChange: ((value: string) => void) | undefined,
): DataTableToolbarSearch | undefined {
  const canChange =
    mode === 'client'
      ? globalFilter === undefined || onGlobalFilterChange !== undefined
      : globalFilter !== undefined && onGlobalFilterChange !== undefined
  return search && canChange ? search : undefined
}

export function createFilterChangeHandler(
  globalFilter: string | undefined,
  setInternalFilter: (value: string) => void,
  onGlobalFilterChange: ((value: string) => void) | undefined,
) {
  return (value: string) => {
    if (globalFilter === undefined) {
      setInternalFilter(value)
    }
    onGlobalFilterChange?.(value)
  }
}

export function createSortingChangeHandler(
  mode: DataTableMode,
  setSortingState: (updater: Parameters<OnChangeFn<SortingState>>[0]) => void,
  setInternalPagination: React.Dispatch<
    React.SetStateAction<{
      pageIndex: number
      pageSize: number
    }>
  >,
): OnChangeFn<SortingState> {
  return (updater) => {
    setSortingState(updater)
    if (mode === 'client') {
      setInternalPagination((current) => ({ ...current, pageIndex: 0 }))
    }
  }
}
