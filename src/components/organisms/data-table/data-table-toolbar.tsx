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

export interface DataTableToolbarProps {
  actions?: ReactNode
  columns?: DataTableToolbarColumns[]
  onColumnVisibilityChange?: (id: string, visible: boolean) => void
  onResetColumns?: () => void
  onSearchChange?: (value: string) => void
  search?: {
    label: string
    placeholder?: string
  }
  searchValue?: string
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
  columns,
  onColumnVisibilityChange,
  onResetColumns,
  onSearchChange,
  search,
  searchValue = '',
}: DataTableToolbarProps) {
  const idPrefix = useId()
  const showSearch = search !== undefined
  const showColumns = columns !== undefined && columns.length > 0
  const allVisible = showColumns && columns.every((column) => column.visible)

  if (!showSearch && actions == null && !showColumns) {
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
        {actions}
        {showColumns ? (
          <Popover
            content={
              <div className={styles.columnsPanel}>
                <fieldset className={styles.columnsFieldset}>
                  <legend className={styles.columnsLegend}>
                    Columnas visibles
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
                  Mostrar todas
                </Button>
              </div>
            }
            label="Columnas visibles"
          >
            <Button appearance="outlined" size="sm" variant="default">
              <ColumnsIcon />
              Columnas
            </Button>
          </Popover>
        ) : null}
      </div>
    </div>
  )
}
