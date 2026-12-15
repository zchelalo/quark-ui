import type { ColumnDef, RowSelectionState } from '@tanstack/react-table'
import { Checkbox } from '@/components/atoms/checkbox'
import type { DataTableRowSelection } from '@/components/organisms/data-table/data-table-types'

export const SELECTION_COLUMN_ID = '__selection__'

export interface SelectionColumnOptions<TData> {
  canSelect: (row: TData) => boolean
  deselectAllLabel?: string
  disabled: boolean
  getRowLabel?: (row: TData) => string
  onSelectionChange: (next: RowSelectionState) => void
  selectAllLabel?: string
  selectRowLabel?: (rowLabel: string) => string
}

function getSelectedIds(selection: RowSelectionState | undefined): Set<string> {
  const selected = new Set<string>()
  for (const [id, value] of Object.entries(selection ?? {})) {
    if (value) {
      selected.add(id)
    }
  }
  return selected
}

export function createSelectionColumn<TData>(
  options: SelectionColumnOptions<TData>,
): ColumnDef<TData, unknown> {
  return {
    id: SELECTION_COLUMN_ID,
    enableHiding: false,
    enableSorting: false,
    header: ({ table }) => {
      const rows = table.getRowModel().rows
      const selection = table.getState().rowSelection
      const selectedIds = getSelectedIds(selection)
      const eligibleRows = rows.filter((row) => options.canSelect(row.original))
      const selectedOnPage = eligibleRows.filter((row) =>
        selectedIds.has(row.id),
      )
      const allSelected =
        eligibleRows.length > 0 && selectedOnPage.length === eligibleRows.length
      const someSelected = selectedOnPage.length > 0 && !allSelected

      return (
        <Checkbox
          aria-label={
            allSelected
              ? (options.deselectAllLabel ??
                'Deseleccionar todas las filas elegibles de esta página')
              : (options.selectAllLabel ??
                'Seleccionar todas las filas elegibles de esta página')
          }
          checked={allSelected}
          disabled={options.disabled || eligibleRows.length === 0}
          indeterminate={someSelected}
          onChange={() => {
            if (options.disabled) {
              return
            }
            const next = { ...(selection ?? {}) }
            if (allSelected) {
              for (const row of eligibleRows) {
                delete next[row.id]
              }
            } else {
              for (const row of eligibleRows) {
                next[row.id] = true
              }
            }
            options.onSelectionChange(next)
          }}
        />
      )
    },
    cell: ({ row, table }) => {
      const selected = table.getState().rowSelection?.[row.id] === true
      const selectable = options.canSelect(row.original)
      const rowLabel = options.getRowLabel
        ? options.getRowLabel(row.original)
        : `fila ${row.id}`

      return (
        <Checkbox
          aria-label={
            options.selectRowLabel
              ? options.selectRowLabel(rowLabel)
              : `Seleccionar ${rowLabel}`
          }
          checked={selected}
          disabled={options.disabled || !selectable}
          onChange={(event) => {
            if (options.disabled) {
              return
            }
            const selection = table.getState().rowSelection ?? {}
            const next = { ...selection }
            if (event.currentTarget.checked) {
              next[row.id] = true
            } else {
              delete next[row.id]
            }
            options.onSelectionChange(next)
          }}
        />
      )
    },
  }
}

export function createRowSelectionHandlers<TData>(
  rowSelection: DataTableRowSelection<TData> | undefined,
  setInternalRowSelection: (next: RowSelectionState) => void,
  selectionLocked: boolean,
) {
  const updateRowSelection = (next: RowSelectionState) => {
    if (!rowSelection || selectionLocked) {
      return
    }
    if (rowSelection.value === undefined) {
      setInternalRowSelection(next)
    }
    rowSelection.onChange?.(next)
  }

  return {
    clearSelection: () => updateRowSelection({}),
    updateRowSelection,
  }
}
