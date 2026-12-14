import { flexRender, type Table } from '@tanstack/react-table'
import { Skeleton } from '@/components/atoms/skeleton'
import styles from '@/components/organisms/data-table/data-table.module.css'

export function DataTableBody<TData>({
  columnCount,
  emptyMessage,
  initialLoading,
  table,
}: {
  columnCount: number
  emptyMessage: string
  initialLoading: boolean
  table: Table<TData>
}) {
  const rows = table.getRowModel().rows

  return (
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
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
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
  )
}
