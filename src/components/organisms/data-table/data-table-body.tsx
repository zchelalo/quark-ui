import { flexRender, type Table } from '@tanstack/react-table'
import type { Virtualizer } from '@tanstack/react-virtual'
import { Skeleton } from '@/components/atoms/skeleton'
import styles from '@/components/organisms/data-table/data-table.module.css'
import { SELECTION_COLUMN_ID } from '@/components/organisms/data-table/data-table-selection'

function renderCells<TData>(
  row: ReturnType<Table<TData>['getRowModel']>['rows'][number],
) {
  return row.getVisibleCells().map((cell) => (
    <td
      className={
        cell.column.id === SELECTION_COLUMN_ID
          ? styles.selectionCell
          : undefined
      }
      key={cell.id}
    >
      {flexRender(cell.column.columnDef.cell, cell.getContext())}
    </td>
  ))
}

export function DataTableBody<TData>({
  columnCount,
  emptyMessage,
  initialLoading,
  rowIndexOffset,
  table,
  virtualizer,
}: {
  columnCount: number
  emptyMessage: string
  initialLoading: boolean
  rowIndexOffset: number
  table: Table<TData>
  virtualizer?: Virtualizer<HTMLDivElement, HTMLTableRowElement>
}) {
  const rows = table.getRowModel().rows
  const virtualItems = virtualizer?.getVirtualItems() ?? []
  const firstVirtual = virtualItems[0]
  const lastVirtual = virtualItems[virtualItems.length - 1]
  const paddingTop = firstVirtual?.start ?? 0
  const paddingBottom =
    virtualizer && lastVirtual
      ? Math.max(0, virtualizer.getTotalSize() - lastVirtual.end)
      : 0

  return (
    <tbody>
      {initialLoading ? (
        Array.from({ length: 5 }, (_, rowIndex) => (
          <tr key={`skeleton-${rowIndex.toString()}`}>
            {Array.from({ length: columnCount }, (_, cellIndex) => (
              <td key={`skeleton-cell-${cellIndex.toString()}`}>
                <Skeleton />
              </td>
            ))}
          </tr>
        ))
      ) : virtualizer ? (
        <>
          {paddingTop > 0 ? (
            // biome-ignore lint/a11y/noAriaHiddenOnFocusable: spacer row is purely visual.
            <tr aria-hidden="true" className={styles.virtualSpacer}>
              <td colSpan={columnCount} style={{ height: paddingTop }} />
            </tr>
          ) : null}
          {virtualItems.map((virtualItem) => {
            const row = rows[virtualItem.index]
            if (!row) {
              return null
            }
            return (
              <tr
                aria-rowindex={rowIndexOffset + virtualItem.index}
                data-index={virtualItem.index}
                data-row-id={row.id}
                key={row.id}
                ref={virtualizer.measureElement}
              >
                {renderCells(row)}
              </tr>
            )
          })}
          {paddingBottom > 0 ? (
            // biome-ignore lint/a11y/noAriaHiddenOnFocusable: spacer row is purely visual.
            <tr aria-hidden="true" className={styles.virtualSpacer}>
              <td colSpan={columnCount} style={{ height: paddingBottom }} />
            </tr>
          ) : null}
        </>
      ) : (
        rows.map((row) => (
          <tr data-row-id={row.id} key={row.id}>
            {renderCells(row)}
          </tr>
        ))
      )}
      {!initialLoading && rows.length === 0 ? (
        <tr>
          <td className={styles.empty} colSpan={columnCount}>
            {emptyMessage}
          </td>
        </tr>
      ) : null}
    </tbody>
  )
}
