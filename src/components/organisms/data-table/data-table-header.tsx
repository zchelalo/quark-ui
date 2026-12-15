import { flexRender, type Table } from '@tanstack/react-table'
import styles from '@/components/organisms/data-table/data-table.module.css'
import { SELECTION_COLUMN_ID } from '@/components/organisms/data-table/data-table-selection'
import { cx } from '@/lib/cx'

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
      <path className={styles.sortUp} d="m7 9 5-5 5 5" />
      <path className={styles.sortDown} d="m7 15 5 5 5-5" />
    </svg>
  )
}

export function DataTableHeader<TData>({ table }: { table: Table<TData> }) {
  return (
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
                className={
                  header.column.id === SELECTION_COLUMN_ID
                    ? styles.selectionCell
                    : undefined
                }
                colSpan={header.colSpan > 0 ? header.colSpan : undefined}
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
  )
}
