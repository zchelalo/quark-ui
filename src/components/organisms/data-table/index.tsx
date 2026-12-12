import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type OnChangeFn,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { useEffect, useState } from 'react'
import { Button } from '@/components/atoms/button'
import { Skeleton } from '@/components/atoms/skeleton'
import { Paginator } from '@/components/molecules/paginator'
import { Select } from '@/components/molecules/select'
import styles from '@/components/organisms/data-table/data-table.module.css'
import { cx } from '@/lib/cx'

export type DataTableMode = 'client' | 'server' | 'cursor'

export interface DataTablePagination {
  pageIndex: number
  pageSize: number
  onPageChange?: (pageIndex: number) => void
  onPageSizeChange?: (pageSize: number) => void
}

export interface DataTableCursor {
  hasNext: boolean
  hasPrevious: boolean
  onNext: () => void
  onPrevious: () => void
  isPending?: boolean
}

export interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[]
  data: TData[]
  mode?: DataTableMode
  loading?: boolean
  emptyMessage?: string
  errorMessage?: string
  onRetry?: () => void
  retryLabel?: string
  tableLabel?: string
  getRowId?: (originalRow: TData, index: number) => string
  rowCount?: number
  pageCount?: number
  pagination?: DataTablePagination
  cursor?: DataTableCursor
  sorting?: SortingState
  onSortingChange?: OnChangeFn<SortingState>
  globalFilter?: string
  pageSizeOptions?: number[]
  pageSizeLabel?: string
  loadingLabel?: string
  rowsLabel?: (count: number) => string
  previousLabel?: string
  nextLabel?: string
  className?: string
}

function SortIcon({ direction }: { direction: false | 'asc' | 'desc' }) {
  return (
    <svg
      aria-hidden="true"
      className={cx(
        styles.sortIcon,
        direction === 'asc' && styles.sortAsc,
        direction === 'desc' && styles.sortDesc,
      )}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m7 9 5-5 5 5" />
      <path d="m7 15 5 5 5-5" />
    </svg>
  )
}

export function DataTable<TData>({
  columns,
  data,
  mode = 'client',
  loading = false,
  emptyMessage = 'Sin resultados.',
  errorMessage,
  onRetry,
  retryLabel = 'Reintentar',
  tableLabel = 'Tabla de datos',
  getRowId,
  rowCount,
  pageCount,
  pagination,
  cursor,
  sorting,
  onSortingChange,
  globalFilter = '',
  pageSizeOptions = [10, 25, 50],
  pageSizeLabel = 'Filas por página',
  loadingLabel = 'Actualizando…',
  rowsLabel,
  previousLabel = 'Anterior',
  nextLabel = 'Siguiente',
  className,
}: DataTableProps<TData>) {
  const [internalPagination, setInternalPagination] = useState({
    pageIndex: 0,
    pageSize: pagination?.pageSize ?? pageSizeOptions[0] ?? 10,
  })
  const [internalSorting, setInternalSorting] = useState<SortingState>([])

  const paginationState =
    mode === 'client' ? internalPagination : (pagination ?? internalPagination)
  const sortingState = sorting ?? internalSorting
  const setSortingState = onSortingChange ?? setInternalSorting

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    setSortingState(updater)
    if (mode === 'client') {
      setInternalPagination((current) => ({ ...current, pageIndex: 0 }))
    }
  }

  // globalFilter is the trigger: a new filter starts at the first page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it only resets pagination.
  useEffect(() => {
    if (mode === 'client') {
      setInternalPagination((current) =>
        current.pageIndex === 0 ? current : { ...current, pageIndex: 0 },
      )
    }
  }, [globalFilter, mode])

  const table = useReactTable({
    columns,
    data,
    getRowId,
    state: {
      pagination: paginationState,
      sorting: sortingState,
      globalFilter,
    },
    onSortingChange: handleSortingChange,
    onPaginationChange: mode === 'client' ? setInternalPagination : undefined,
    manualPagination: mode !== 'client',
    manualSorting: mode !== 'client',
    manualFiltering: mode !== 'client',
    pageCount:
      mode === 'client'
        ? undefined
        : (pageCount ??
          (rowCount !== undefined
            ? Math.ceil(rowCount / paginationState.pageSize)
            : undefined)),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: mode === 'client' ? getFilteredRowModel() : undefined,
    getPaginationRowModel:
      mode === 'client' ? getPaginationRowModel() : undefined,
    getSortedRowModel: mode === 'client' ? getSortedRowModel() : undefined,
    globalFilterFn: 'includesString',
    autoResetPageIndex: mode === 'client',
  })

  const rows = table.getRowModel().rows
  const columnCount = table.getAllLeafColumns().length
  const initialLoading = loading && data.length === 0
  const clientPageCount = table.getPageCount()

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
  }, [mode, clientPageCount, internalPagination.pageIndex])

  const displayedRowCount =
    mode === 'client'
      ? table.getFilteredRowModel().rows.length
      : mode === 'server'
        ? (rowCount ?? data.length)
        : data.length

  const canPrevious =
    mode === 'client'
      ? table.getCanPreviousPage()
      : mode === 'cursor'
        ? (cursor?.hasPrevious ?? false)
        : (pagination?.pageIndex ?? 0) > 0

  const resolvedPageCount =
    mode === 'client'
      ? clientPageCount
      : mode === 'server'
        ? (pageCount ??
          (rowCount !== undefined
            ? Math.ceil(rowCount / paginationState.pageSize)
            : undefined))
        : undefined

  const canNext =
    mode === 'client'
      ? table.getCanNextPage()
      : mode === 'cursor'
        ? (cursor?.hasNext ?? false)
        : resolvedPageCount !== undefined
          ? (pagination?.pageIndex ?? 0) + 1 < resolvedPageCount
          : data.length >= paginationState.pageSize

  const goPrevious = () => {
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
    const size = Number(value)
    if (!Number.isFinite(size)) return
    if (mode === 'client') {
      table.setPageSize(size)
      table.setPageIndex(0)
      return
    }
    pagination?.onPageSizeChange?.(size)
  }

  const rowCountLabels =
    rowsLabel ??
    (mode === 'cursor'
      ? (count: number) => `${count} en esta página`
      : (count: number) => `${count} registros`)

  return (
    <div className={cx(styles.root, className)}>
      {errorMessage ? (
        <div className={styles.error} role="alert">
          <span>{errorMessage}</span>
          {onRetry ? (
            <Button
              appearance="outlined"
              onClick={onRetry}
              size="sm"
              type="button"
              variant="default"
            >
              {retryLabel}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div
        aria-busy={loading || undefined}
        className={cx(
          styles.scroller,
          loading && rows.length > 0 && styles.isRefreshing,
        )}
      >
        <table aria-label={tableLabel} className={styles.table}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  return (
                    <th
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : undefined
                      }
                      key={header.id}
                      scope="col"
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          className={styles.sortButton}
                          onClick={header.column.getToggleSortingHandler()}
                          type="button"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          <SortIcon direction={sorted} />
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {initialLoading
              ? Array.from({ length: 5 }, (_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex.toString()}`}>
                    {Array.from({ length: columnCount }, (_, cellIndex) => (
                      <td key={`skeleton-cell-${cellIndex.toString()}`}>
                        <Skeleton />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
            {!initialLoading && rows.length === 0 ? (
              <tr>
                <td className={styles.empty} colSpan={columnCount}>
                  {emptyMessage}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className={styles.footer}>
        <div className={styles.footerMeta}>
          {mode !== 'cursor' ? (
            <div className={styles.pageSize}>
              <span className={styles.pageSizeLabel}>{pageSizeLabel}</span>
              <Select
                aria-label={pageSizeLabel}
                className={styles.pageSizeSelect}
                controlSize="sm"
                onChange={changePageSize}
                options={pageSizeOptions.map((size) => ({
                  label: String(size),
                  value: String(size),
                }))}
                value={String(paginationState.pageSize)}
              />
            </div>
          ) : null}
          {loading && rows.length > 0 ? (
            <span aria-live="polite" className={styles.loading} role="status">
              {loadingLabel}
            </span>
          ) : null}
        </div>

        <Paginator
          hasNext={canNext}
          hasPrevious={canPrevious}
          isPending={mode === 'cursor' ? (cursor?.isPending ?? false) : false}
          justifyContent="end"
          nextLabel={nextLabel}
          onNext={goNext}
          onPrevious={goPrevious}
          pageCount={mode === 'cursor' ? undefined : resolvedPageCount}
          pageIndex={mode === 'cursor' ? undefined : paginationState.pageIndex}
          previousLabel={previousLabel}
          rowCount={displayedRowCount}
          rowCountLabel={rowCountLabels}
          showNavigation={
            mode === 'cursor' && data.length > 0 ? 'always' : 'available'
          }
        />
      </div>
    </div>
  )
}
