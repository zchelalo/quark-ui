import { Button } from '@/components/atoms/button'
import { Paginator } from '@/components/molecules/paginator'
import { Select } from '@/components/molecules/select'
import styles from '@/components/organisms/data-table/data-table.module.css'
import { DataTableBody } from '@/components/organisms/data-table/data-table-body'
import { DataTableHeader } from '@/components/organisms/data-table/data-table-header'
import { DataTableToolbar } from '@/components/organisms/data-table/data-table-toolbar'
import type * as DataTableTypes from '@/components/organisms/data-table/data-table-types'
import { useDataTableController } from '@/components/organisms/data-table/use-data-table-controller'
import { createScrollKeyHandler } from '@/components/organisms/data-table/use-data-table-virtualizer'
import { cx } from '@/lib/cx'

export type DataTableMode = DataTableTypes.DataTableMode
export type DataTablePagination = DataTableTypes.DataTablePagination
export type DataTableCursor = DataTableTypes.DataTableCursor
export type DataTableToolbarSearch = DataTableTypes.DataTableToolbarSearch
export type DataTableToolbarConfig = DataTableTypes.DataTableToolbarConfig
export type DataTableColumnOption = DataTableTypes.DataTableColumnOption
export type DataTableColumnVisibility = DataTableTypes.DataTableColumnVisibility
export type DataTableRowSelection<TData> =
  DataTableTypes.DataTableRowSelection<TData>
export type DataTableVirtualization = DataTableTypes.DataTableVirtualization
export type DataTableProps<TData> = DataTableTypes.DataTableProps<TData>

export function DataTable<TData>(props: DataTableProps<TData>) {
  const {
    className,
    cursor,
    data,
    emptyMessage = 'Sin resultados.',
    errorMessage,
    loading = false,
    columnsButtonLabel = 'Columnas',
    columnsLabel = 'Columnas visibles',
    loadingLabel = 'Actualizando…',
    nextLabel = 'Siguiente',
    onRetry,
    pageLabel,
    pageSizeLabel = 'Filas por página',
    pageSizeOptions = [10, 25, 50],
    previousLabel = 'Anterior',
    resetColumnsLabel = 'Mostrar todas',
    retryLabel = 'Reintentar',
    scrollAreaLabel = (label) => `${label}: área desplazable`,
    selectionCountLabel = (count) =>
      count === 1 ? '1 fila seleccionada' : `${count} filas seleccionadas`,
    clearSelectionLabel = 'Limpiar selección',
    tableLabel = 'Tabla de datos',
    virtualizationToggleLabel = (allRowsVisible) =>
      allRowsVisible ? 'Volver a la vista virtual' : 'Mostrar todas las filas',
  } = props

  const {
    applyColumnVisibility,
    canNext,
    canPrevious,
    changePageSize,
    clearSelection,
    columnCount,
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
  } = useDataTableController(props)
  const handleScrollKeyDown = createScrollKeyHandler(
    scrollRef,
    virtualizerActive,
  )

  return (
    <div className={cx(styles.root, className)}>
      {errorMessage ? (
        <div className={styles.error} role="alert">
          <span>{errorMessage}</span>
          {onRetry ? (
            <Button
              appearance="outlined"
              onClick={() => onRetry()}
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
        clearSelectionLabel={clearSelectionLabel}
        columns={toolbarColumns}
        columnsButtonLabel={columnsButtonLabel}
        columnsLabel={columnsLabel}
        onColumnVisibilityChange={(id, visible) =>
          applyColumnVisibility({ ...visibilityState, [id]: visible })
        }
        onResetColumns={() => applyColumnVisibility({})}
        onSearchChange={handleFilterChange}
        resetColumnsLabel={resetColumnsLabel}
        search={searchConfig}
        searchValue={filterValue}
        selection={
          rowSelection
            ? {
                count: selectedCount,
                disabled: selectionLocked,
                onClear: clearSelection,
              }
            : undefined
        }
        selectionCountLabel={selectionCountLabel}
        virtualization={
          virtualizationAvailable
            ? {
                allRowsVisible: showAllVirtualizedRows,
                onToggle: () =>
                  setShowAllVirtualizedRows((current) => !current),
              }
            : undefined
        }
        virtualizationToggleLabel={virtualizationToggleLabel}
      />

      <section
        aria-busy={loading || undefined}
        aria-label={virtualizerActive ? scrollAreaLabel(tableLabel) : undefined}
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
                disabled={loading}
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
          isPending={
            loading || (mode === 'cursor' && (cursor?.isPending ?? false))
          }
          justifyContent="end"
          nextLabel={nextLabel}
          onNext={goNext}
          onPrevious={goPrevious}
          pageCount={mode === 'cursor' ? undefined : resolvedPageCount}
          pageIndex={mode === 'cursor' ? undefined : paginationState.pageIndex}
          pageLabel={pageLabel}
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
