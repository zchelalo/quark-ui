import type { Table } from '@tanstack/react-table'
import type {
  DataTableCursor,
  DataTableMode,
  DataTablePagination,
} from '@/components/organisms/data-table/data-table-types'

export function getDisplayedRowCount<TData>(
  mode: DataTableMode,
  table: Table<TData>,
  rowCount: number | undefined,
  dataLength: number,
): number {
  if (mode === 'client') {
    return table.getFilteredRowModel().rows.length
  }
  return mode === 'server' ? (rowCount ?? dataLength) : dataLength
}

export function getCanPrevious<TData>(
  mode: DataTableMode,
  table: Table<TData>,
  cursor: DataTableCursor | undefined,
  pagination: DataTablePagination | undefined,
): boolean {
  if (mode === 'client') {
    return table.getCanPreviousPage()
  }
  if (mode === 'cursor') {
    return cursor?.hasPrevious ?? false
  }
  return (pagination?.pageIndex ?? 0) > 0
}

export function resolvePageCount(
  mode: DataTableMode,
  clientPageCount: number,
  pageCount: number | undefined,
  rowCount: number | undefined,
  pageSize: number,
): number | undefined {
  if (mode === 'client') {
    return clientPageCount
  }
  if (mode === 'server') {
    return (
      pageCount ??
      (rowCount !== undefined ? Math.ceil(rowCount / pageSize) : undefined)
    )
  }
  return undefined
}

export function getCanNext<TData>(
  mode: DataTableMode,
  table: Table<TData>,
  cursor: DataTableCursor | undefined,
  resolvedPageCount: number | undefined,
  pagination: DataTablePagination | undefined,
  pageSize: number,
  dataLength: number,
): boolean {
  if (mode === 'client') {
    return table.getCanNextPage()
  }
  if (mode === 'cursor') {
    return cursor?.hasNext ?? false
  }
  if (resolvedPageCount !== undefined) {
    return (pagination?.pageIndex ?? 0) + 1 < resolvedPageCount
  }
  return dataLength >= pageSize
}

export function getRowCountLabels(
  rowsLabel: ((count: number) => string) | undefined,
  mode: DataTableMode,
) {
  return (
    rowsLabel ??
    (mode === 'cursor'
      ? (count: number) => `${count} en esta página`
      : (count: number) => `${count} registros`)
  )
}

export function createPaginationActions<TData>(
  mode: DataTableMode,
  table: Table<TData>,
  cursor: DataTableCursor | undefined,
  pagination: DataTablePagination | undefined,
  locks: { navigation?: boolean; pageSize?: boolean } = {},
) {
  const goPrevious = () => {
    if (locks.navigation) {
      return
    }
    if (mode === 'client') {
      table.previousPage()
      return
    }
    if (mode === 'cursor') {
      cursor?.onPrevious()
      return
    }
    const current = pagination?.pageIndex ?? 0
    if (current > 0) pagination?.onPageChange?.(current - 1)
  }
  const goNext = () => {
    if (locks.navigation) {
      return
    }
    if (mode === 'client') {
      table.nextPage()
      return
    }
    if (mode === 'cursor') {
      cursor?.onNext()
      return
    }
    const current = pagination?.pageIndex ?? 0
    pagination?.onPageChange?.(current + 1)
  }
  const changePageSize = (value: string) => {
    if (locks.pageSize) {
      return
    }
    const size = Number(value)
    if (!Number.isFinite(size)) return
    if (mode === 'client') {
      table.setPageSize(size)
      table.setPageIndex(0)
      return
    }
    pagination?.onPageSizeChange?.(size)
  }
  return { changePageSize, goNext, goPrevious }
}
