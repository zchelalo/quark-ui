import {
  type ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type RowSelectionState,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from '@tanstack/react-table'
import { useRef, useState } from 'react'
import {
  createFilterChangeHandler,
  createSortingChangeHandler,
  getSearchConfig,
} from '@/components/organisms/data-table/data-table-controls'
import {
  createPaginationActions,
  getCanNext,
  getCanPrevious,
  getDisplayedRowCount,
  getRowCountLabels,
  resolvePageCount,
} from '@/components/organisms/data-table/data-table-pagination'
import {
  createRowSelectionHandlers,
  createSelectionColumn,
  SELECTION_COLUMN_ID,
} from '@/components/organisms/data-table/data-table-selection'
import type { DataTableProps } from '@/components/organisms/data-table/data-table-types'
import {
  applyVisibilityState,
  buildToolbarColumns,
  buildVisibilityOptions,
} from '@/components/organisms/data-table/data-table-visibility'
import { useDataTableEffects } from '@/components/organisms/data-table/use-data-table-effects'
import {
  MIN_VIRTUALIZED_ROWS,
  useDataTableVirtualizer,
} from '@/components/organisms/data-table/use-data-table-virtualizer'

export function useDataTableController<TData>({
  columns,
  data,
  mode = 'client',
  loading = false,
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
  rowsLabel,
  selectAllLabel,
  deselectAllLabel,
  selectRowLabel,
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

  const { clearSelection, updateRowSelection } = createRowSelectionHandlers(
    rowSelection,
    setInternalRowSelection,
    selectionLocked,
  )

  const tableColumns: ColumnDef<TData, unknown>[] = rowSelection
    ? [
        createSelectionColumn<TData>({
          canSelect: (row) => rowSelection.canSelect?.(row) ?? true,
          deselectAllLabel,
          disabled: selectionLocked,
          getRowLabel: rowSelection.getRowLabel,
          onSelectionChange: updateRowSelection,
          selectAllLabel,
          selectRowLabel,
        }),
        ...columns,
      ]
    : columns

  const searchConfig = getSearchConfig(
    mode,
    toolbar?.search,
    globalFilter,
    onGlobalFilterChange,
  )
  const handleFilterChange = createFilterChangeHandler(
    globalFilter,
    setInternalGlobalFilter,
    onGlobalFilterChange,
  )
  const handleSortingChange = createSortingChangeHandler(
    mode,
    setSortingState,
    setInternalPagination,
  )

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

  const visibilityColumns = buildVisibilityOptions(table, columnVisibility)

  const applyColumnVisibility = (nextState: VisibilityState) => {
    if (!columnVisibility) {
      return
    }
    const sanitized = applyVisibilityState(
      table,
      columnVisibility,
      visibilityState,
      visibilityColumns,
      nextState,
    )
    if (!sanitized) {
      return
    }
    if (columnVisibility.value === undefined) {
      setInternalColumnVisibility(sanitized)
    }
    columnVisibility.onChange?.(sanitized)
  }

  useDataTableEffects({
    clientPageCount,
    filterValue,
    internalPagination,
    mode,
    paginationState,
    scrollRef,
    setInternalPagination,
    sortingState,
  })

  const displayedRowCount = getDisplayedRowCount(
    mode,
    table,
    rowCount,
    data.length,
  )
  const canPrevious = getCanPrevious(mode, table, cursor, pagination)
  const resolvedPageCount = resolvePageCount(
    mode,
    clientPageCount,
    pageCount,
    rowCount,
    paginationState.pageSize,
  )
  const canNext = getCanNext(
    mode,
    table,
    cursor,
    resolvedPageCount,
    pagination,
    paginationState.pageSize,
    data.length,
  )

  const { goNext, goPrevious, changePageSize } = createPaginationActions(
    mode,
    table,
    cursor,
    pagination,
    { navigation: selectionLocked, pageSize: loading },
  )

  const selectedCount = Object.values(selectionState).filter(Boolean).length
  const rowCountLabels = getRowCountLabels(rowsLabel, mode)
  const toolbarColumns = buildToolbarColumns(
    visibilityColumns,
    visibleDataColumnCount,
  )

  return {
    applyColumnVisibility,
    canNext,
    canPrevious,
    changePageSize,
    clearSelection,
    columnCount,
    data,
    displayedRowCount,
    filterValue,
    goNext,
    goPrevious,
    handleFilterChange,
    initialLoading,
    mode,
    paginationState,
    resolvedPageCount,
    rowCountLabels,
    rowSelection,
    rowVirtualizer,
    rows,
    scrollRef,
    searchConfig,
    selectedCount,
    selectionLocked,
    setShowAllVirtualizedRows,
    showAllVirtualizedRows,
    table,
    toolbar,
    toolbarColumns,
    virtualizerActive,
    virtualization,
    virtualizationAvailable,
    visibilityState,
    cursor,
  }
}
