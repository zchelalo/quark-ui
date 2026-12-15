import { type ReactNode, useId } from 'react'
import { Button } from '@/components/atoms/button'
import { Checkbox } from '@/components/atoms/checkbox'
import { InputText } from '@/components/atoms/input-text'
import { Popover } from '@/components/molecules/popover'
import styles from '@/components/organisms/data-table/data-table.module.css'

export interface DataTableToolbarColumns {
  disabled?: boolean
  id: string
  label: string
  visible: boolean
}

export interface DataTableToolbarSelection {
  count: number
  disabled?: boolean
  onClear: () => void
}

export interface DataTableToolbarVirtualization {
  allRowsVisible: boolean
  onToggle: () => void
}

export interface DataTableToolbarProps {
  actions?: ReactNode
  clearSelectionLabel?: string
  columns?: DataTableToolbarColumns[]
  columnsButtonLabel?: string
  columnsLabel?: string
  onColumnVisibilityChange?: (id: string, visible: boolean) => void
  onResetColumns?: () => void
  onSearchChange?: (value: string) => void
  resetColumnsLabel?: string
  search?: {
    label: string
    placeholder?: string
  }
  searchValue?: string
  selection?: DataTableToolbarSelection
  selectionCountLabel?: (count: number) => string
  virtualization?: DataTableToolbarVirtualization
  virtualizationToggleLabel?: (allRowsVisible: boolean) => string
}

function ColumnsIcon() {
  return (
    <svg
      aria-hidden="true"
      className={styles.columnIcon}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <rect height="16" rx="2" width="16" x="4" y="4" />
      <path d="M10 4v16M15 4v16" />
    </svg>
  )
}

export function DataTableToolbar({
  actions,
  clearSelectionLabel = 'Limpiar selección',
  columns,
  columnsButtonLabel = 'Columnas',
  columnsLabel = 'Columnas visibles',
  onColumnVisibilityChange,
  onResetColumns,
  onSearchChange,
  resetColumnsLabel = 'Mostrar todas',
  search,
  searchValue = '',
  selection,
  selectionCountLabel = (count) =>
    count === 1 ? '1 fila seleccionada' : `${count} filas seleccionadas`,
  virtualization,
  virtualizationToggleLabel = (allRowsVisible) =>
    allRowsVisible ? 'Volver a la vista virtual' : 'Mostrar todas las filas',
}: DataTableToolbarProps) {
  const idPrefix = useId()
  const showSearch = search !== undefined
  const showColumns = columns !== undefined && columns.length > 0
  const showSelection = selection !== undefined && selection.count > 0
  const showVirtualization = virtualization !== undefined
  const allVisible = showColumns && columns.every((column) => column.visible)

  if (
    !showSearch &&
    actions == null &&
    !showColumns &&
    !showSelection &&
    !showVirtualization
  ) {
    return null
  }

  return (
    <div className={styles.toolbar}>
      {showSearch ? (
        <div className={styles.toolbarSearch}>
          <InputText
            aria-label={search.label}
            controlSize="sm"
            onChange={(event) => onSearchChange?.(event.target.value)}
            placeholder={search.placeholder}
            type="search"
            value={searchValue}
          />
        </div>
      ) : null}

      <div className={styles.toolbarActions}>
        {showSelection ? (
          <div className={styles.toolbarSelection}>
            <span
              aria-live="polite"
              className={styles.selectionCount}
              role="status"
            >
              {selectionCountLabel(selection.count)}
            </span>
            <Button
              appearance="outlined"
              disabled={selection.disabled}
              onClick={() => selection.onClear()}
              size="sm"
              type="button"
              variant="default"
            >
              {clearSelectionLabel}
            </Button>
          </div>
        ) : null}
        {actions}
        {showVirtualization ? (
          <Button
            appearance="outlined"
            onClick={() => virtualization.onToggle()}
            size="sm"
            type="button"
            variant="default"
          >
            {virtualizationToggleLabel(virtualization.allRowsVisible)}
          </Button>
        ) : null}
        {showColumns ? (
          <Popover
            content={
              <div className={styles.columnsPanel}>
                <fieldset className={styles.columnsFieldset}>
                  <legend className={styles.columnsLegend}>
                    {columnsLabel}
                  </legend>
                  {columns.map((column) => {
                    const inputId = `${idPrefix}-${column.id}`
                    return (
                      <label
                        className={styles.columnOption}
                        htmlFor={inputId}
                        key={column.id}
                      >
                        <Checkbox
                          checked={column.visible}
                          disabled={column.disabled}
                          id={inputId}
                          onChange={(event) =>
                            onColumnVisibilityChange?.(
                              column.id,
                              event.currentTarget.checked,
                            )
                          }
                        />
                        <span>{column.label}</span>
                      </label>
                    )
                  })}
                </fieldset>
                <Button
                  appearance="outlined"
                  disabled={allVisible}
                  onClick={() => onResetColumns?.()}
                  size="sm"
                  type="button"
                  variant="default"
                >
                  {resetColumnsLabel}
                </Button>
              </div>
            }
            label={columnsLabel}
          >
            <Button appearance="outlined" size="sm" variant="default">
              <ColumnsIcon />
              {columnsButtonLabel}
            </Button>
          </Popover>
        ) : null}
      </div>
    </div>
  )
}
