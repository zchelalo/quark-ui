import type { Column, Table, VisibilityState } from '@tanstack/react-table'
import { SELECTION_COLUMN_ID } from '@/components/organisms/data-table/data-table-selection'
import type { DataTableColumnVisibility } from '@/components/organisms/data-table/data-table-types'

export interface VisibilityOption<TData> {
  column: Column<TData, unknown>
  id: string
  label: string
}

export function buildVisibilityOptions<TData>(
  table: Table<TData>,
  config: DataTableColumnVisibility | undefined,
): VisibilityOption<TData>[] {
  if (!config) {
    return []
  }
  return config.columns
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
}

export function applyVisibilityState<TData>(
  table: Table<TData>,
  config: DataTableColumnVisibility | undefined,
  current: VisibilityState,
  options: VisibilityOption<TData>[],
  nextState: VisibilityState,
): VisibilityState | null {
  if (!config) {
    return null
  }
  const allowedIds = new Set(options.map((option) => option.id))
  const sanitized: VisibilityState = { ...current }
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
  return hasVisibleColumn ? sanitized : null
}

export function buildToolbarColumns<TData>(
  options: VisibilityOption<TData>[],
  visibleDataColumnCount: number,
) {
  if (options.length === 0) {
    return undefined
  }
  return options.map((option) => {
    const visible = option.column.getIsVisible()
    return {
      disabled: visible && visibleDataColumnCount <= 1,
      id: option.id,
      label: option.label,
      visible,
    }
  })
}
