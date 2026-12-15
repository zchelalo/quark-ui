import type {
  ColumnDef,
  OnChangeFn,
  RowSelectionState,
  SortingState,
  VisibilityState,
} from '@tanstack/react-table'
import type { ReactNode } from 'react'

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
  pageLabel?: (page: number, total: number) => string
  scrollAreaLabel?: (tableLabel: string) => string
  selectionCountLabel?: (count: number) => string
  clearSelectionLabel?: string
  selectAllLabel?: string
  deselectAllLabel?: string
  selectRowLabel?: (rowLabel: string) => string
  columnsLabel?: string
  resetColumnsLabel?: string
  columnsButtonLabel?: string
  virtualizationToggleLabel?: (allRowsVisible: boolean) => string
  className?: string
}
