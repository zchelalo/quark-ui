import {
  type ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type OnChangeFn,
  type RowSelectionState,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from '@tanstack/react-table'
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Button } from '@/components/atoms/button'
import { Paginator } from '@/components/molecules/paginator'
import { Select } from '@/components/molecules/select'
import styles from '@/components/organisms/data-table/data-table.module.css'
import { DataTableBody } from '@/components/organisms/data-table/data-table-body'
import { DataTableHeader } from '@/components/organisms/data-table/data-table-header'
import {
  createSelectionColumn,
  SELECTION_COLUMN_ID,
} from '@/components/organisms/data-table/data-table-selection'
import { DataTableToolbar } from '@/components/organisms/data-table/data-table-toolbar'
import {
  MIN_VIRTUALIZED_ROWS,
  useDataTableVirtualizer,
} from '@/components/organisms/data-table/use-data-table-virtualizer'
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

export interface DataTableToolbarSearch {
  label: string
  placeholder?: string
}

export interface DataTableToolbarConfig {
  actions?: ReactNode
  search?: DataTableToolbarSearch
}

export interface DataTableColumnOption {
  id: string
  label: string
}

export interface DataTableColumnVisibility {
  columns: DataTableColumnOption[]
  value?: VisibilityState
  defaultValue?: VisibilityState
  onChange?: OnChangeFn<VisibilityState>
}

export interface DataTableRowSelection<TData> {
  value?: RowSelectionState
  defaultValue?: RowSelectionState
  onChange?: OnChangeFn<RowSelectionState>
  canSelect?: (row: TData) => boolean
  getRowLabel?: (row: TData) => string
}

export interface DataTableVirtualization {
  estimateRowHeight?: number
  maxHeight: number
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
  onGlobalFilterChange?: (value: string) => void
  toolbar?: DataTableToolbarConfig
  columnVisibility?: DataTableColumnVisibility
  rowSelection?: DataTableRowSelection<TData>
  virtualization?: DataTableVirtualization
  pageSizeOptions?: number[]
  pageSizeLabel?: string
  loadingLabel?: string
  rowsLabel?: (count: number) => string
  previousLabel?: string
  nextLabel?: string
  className?: string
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
  globalFilter,
  onGlobalFilterChange,
  toolbar,
  columnVisibility,
  rowSelection,
  virtualization,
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
  const [internalGlobalFilter, setInternalGlobalFilter] = useState('')
  const [internalColumnVisibility, setInternalColumnVisibility] =
    useState<VisibilityState>(() => columnVisibility?.defaultValue ?? {})
  const [internalRowSelection, setInternalRowSelection] =
    useState<RowSelectionState>(() => rowSelection?.defaultValue ?? {})
  const [showAllVirtualizedRows, setShowAllVirtualizedRows] = useState(false)
  const scrollRef = useRef<HTMLElement>(null)

  if (rowSelection && !getRowId) {
    throw new Error(
      'DataTable requiere getRowId para activar la selección de filas.',
    )
  }

  const paginationState =
    mode === 'client' ? internalPagination : (pagination ?? internalPagination)
  const sortingState = sorting ?? internalSorting
  const setSortingState = onSortingChange ?? setInternalSorting
  const filterValue = globalFilter ?? internalGlobalFilter
  const visibilityState = columnVisibility
    ? (columnVisibility.value ?? internalColumnVisibility)
    : {}
  const selectionState = rowSelection
    ? (rowSelection.value ?? internalRowSelection)
    : {}
  const selectionLocked =
    loading || (mode === 'cursor' && (cursor?.isPending ?? false))

  const updateRowSelection = (next: RowSelectionState) => {
    if (!rowSelection) {
      return
    }
    if (rowSelection.value === undefined) {
      setInternalRowSelection(next)
    }
    rowSelection.onChange?.(next)
  }

  const tableColumns: ColumnDef<TData, unknown>[] = rowSelection
    ? [
        createSelectionColumn<TData>({
          canSelect: (row) => rowSelection.canSelect?.(row) ?? true,
          disabled: selectionLocked,
          getRowLabel: rowSelection.getRowLabel,
          onSelectionChange: updateRowSelection,
        }),
        ...columns,
      ]
    : columns

  const searchCanChange =
    mode === 'client'
      ? globalFilter === undefined || onGlobalFilterChange !== undefined
      : globalFilter !== undefined && onGlobalFilterChange !== undefined
  const searchConfig =
    toolbar?.search && searchCanChange ? toolbar.search : undefined

  const handleFilterChange = (value: string) => {
    if (globalFilter === undefined) {
      setInternalGlobalFilter(value)
    }
    onGlobalFilterChange?.(value)
  }

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    setSortingState(updater)
    if (mode === 'client') {
      setInternalPagination((current) => ({ ...current, pageIndex: 0 }))
    }
  }

  // A new filter starts at the first page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it only resets pagination.
  useEffect(() => {
    if (mode === 'client') {
      setInternalPagination((current) =>
        current.pageIndex === 0 ? current : { ...current, pageIndex: 0 },
      )
    }
  }, [filterValue, mode])

  const table = useReactTable({
    columns: tableColumns,
    data,
    getRowId,
    state: {
      pagination: paginationState,
      sorting: sortingState,
      globalFilter: filterValue,
      columnVisibility: visibilityState,
      rowSelection: selectionState,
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
  const virtualizationAvailable =
    virtualization !== undefined &&
    mode === 'client' &&
    rowSelection === undefined &&
    rows.length >= MIN_VIRTUALIZED_ROWS
  const virtualizerActive = virtualizationAvailable && !showAllVirtualizedRows
  const rowVirtualizer = useDataTableVirtualizer({
    enabled: virtualizerActive,
    estimateRowHeight: virtualization?.estimateRowHeight ?? 44,
    getItemKey: (index) => rows[index]?.id ?? index,
    rowCount: rows.length,
    scrollRef,
  })
  const visibleLeafColumns = table.getVisibleLeafColumns()
  const visibleDataColumnCount = visibleLeafColumns.filter(
    (column) => column.id !== SELECTION_COLUMN_ID,
  ).length
  const columnCount = Math.max(1, visibleLeafColumns.length)
  const initialLoading = loading && data.length === 0
  const clientPageCount = table.getPageCount()

  const visibilityColumns = columnVisibility
    ? columnVisibility.columns
        .map((option) => {
          const column = table.getColumn(option.id)
          if (
            !column ||
            column.id === SELECTION_COLUMN_ID ||
            column.columns.length > 0 ||
            !column.getCanHide()
          ) {
            return null
          }
          return { column, id: option.id, label: option.label }
        })
        .filter((option) => option !== null)
    : []

  const applyColumnVisibility = (nextState: VisibilityState) => {
    if (!columnVisibility) {
      return
    }
    const allowedIds = new Set(visibilityColumns.map((option) => option.id))
    const sanitized: VisibilityState = { ...visibilityState }
    for (const id of allowedIds) {
      if (Object.hasOwn(nextState, id)) {
        sanitized[id] = nextState[id]
      } else {
        delete sanitized[id]
      }
    }
    const hasVisibleColumn = table
      .getAllLeafColumns()
      .filter((column) => column.id !== SELECTION_COLUMN_ID)
      .some((column) => sanitized[column.id] !== false)
    if (!hasVisibleColumn) {
      return
    }
    if (columnVisibility.value === undefined) {
      setInternalColumnVisibility(sanitized)
    }
    columnVisibility.onChange?.(sanitized)
  }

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

  const selectedCount = Object.values(selectionState).filter(Boolean).length
  const clearSelection = () => updateRowSelection({})

  const handleScrollKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const scroller = scrollRef.current
    if (
      !virtualizerActive ||
      scroller === null ||
      event.target !== event.currentTarget
    ) {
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

  const rowCountLabels =
    rowsLabel ??
    (mode === 'cursor'
      ? (count: number) => `${count} en esta página`
      : (count: number) => `${count} registros`)

  const toolbarColumns =
    visibilityColumns.length > 0
      ? visibilityColumns.map((option) => {
          const visible = option.column.getIsVisible()
          return {
            disabled: visible && visibleDataColumnCount <= 1,
            id: option.id,
            label: option.label,
            visible,
          }
        })
      : undefined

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

      <DataTableToolbar
        actions={toolbar?.actions}
        columns={toolbarColumns}
        onColumnVisibilityChange={(id, visible) =>
          applyColumnVisibility({ ...visibilityState, [id]: visible })
        }
        onResetColumns={() => applyColumnVisibility({})}
        onSearchChange={handleFilterChange}
        search={searchConfig}
        searchValue={filterValue}
        selection={
          rowSelection
            ? { count: selectedCount, onClear: clearSelection }
            : undefined
        }
        virtualization={
          virtualizationAvailable
            ? {
                allRowsVisible: showAllVirtualizedRows,
                onToggle: () =>
                  setShowAllVirtualizedRows((current) => !current),
              }
            : undefined
        }
      />

      <section
        aria-busy={loading || undefined}
        aria-label={
          virtualizerActive ? `${tableLabel}: área desplazable` : undefined
        }
        className={cx(
          styles.scroller,
          loading && rows.length > 0 && styles.isRefreshing,
          virtualizerActive && styles.isVirtualized,
        )}
        onKeyDown={handleScrollKeyDown}
        ref={scrollRef}
        style={
          virtualizerActive && virtualization
            ? { maxHeight: virtualization.maxHeight }
            : undefined
        }
        tabIndex={virtualizerActive ? 0 : undefined}
      >
        <table
          aria-label={tableLabel}
          aria-rowcount={
            virtualizerActive
              ? table.getHeaderGroups().length + rows.length
              : undefined
          }
          className={styles.table}
        >
          <DataTableHeader table={table} />
          <DataTableBody
            columnCount={columnCount}
            emptyMessage={emptyMessage}
            initialLoading={initialLoading}
            rowIndexOffset={table.getHeaderGroups().length + 1}
            table={table}
            virtualizer={virtualizerActive ? rowVirtualizer : undefined}
          />
        </table>
      </section>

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
