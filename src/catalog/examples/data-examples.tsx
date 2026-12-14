import type {
  ColumnDef,
  OnChangeFn,
  RowSelectionState,
  SortingState,
} from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { ComponentExampleCard } from '@/catalog/examples/component-example-card'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import { Button } from '@/components/atoms/button'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import { DataTable } from '@/components/organisms/data-table'

interface PersonRow {
  id: string
  name: string
  role: string
  city: string
}

const roles = ['Diseño', 'Frontend', 'Datos', 'Producto', 'Calidad']
const cities = ['Bogotá', 'Medellín', 'Ciudad de México', 'São Paulo']

const clientPeople: PersonRow[] = Array.from({ length: 23 }, (_, index) => ({
  id: `client-${index + 1}`,
  name: `Persona ${String(index + 1).padStart(2, '0')}`,
  role: roles[index % roles.length] ?? 'Producto',
  city: cities[index % cities.length] ?? 'Bogotá',
}))

const serverPeople: PersonRow[] = Array.from({ length: 45 }, (_, index) => ({
  id: `server-${index + 1}`,
  name: `Registro ${String(index + 1).padStart(2, '0')}`,
  role: roles[index % roles.length] ?? 'Producto',
  city: cities[index % cities.length] ?? 'Bogotá',
}))

const cursorPeople: PersonRow[] = Array.from({ length: 15 }, (_, index) => ({
  id: `cursor-${index + 1}`,
  name: `Cursor ${String(index + 1).padStart(2, '0')}`,
  role: roles[index % roles.length] ?? 'Producto',
  city: cities[index % cities.length] ?? 'Bogotá',
}))

const virtualPeople: PersonRow[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `virtual-${index + 1}`,
  name: `Persona ${String(index + 1).padStart(4, '0')}`,
  role: roles[index % roles.length] ?? 'Producto',
  city: cities[index % cities.length] ?? 'Bogotá',
}))

const personColumns: ColumnDef<PersonRow, unknown>[] = [
  { accessorKey: 'name', header: 'Nombre' },
  { accessorKey: 'role', header: 'Rol' },
  { accessorKey: 'city', header: 'Ciudad' },
]

const cursorColumns: ColumnDef<PersonRow, unknown>[] = [
  { accessorKey: 'name', enableSorting: false, header: 'Nombre' },
  { accessorKey: 'role', enableSorting: false, header: 'Rol' },
  { accessorKey: 'city', enableSorting: false, header: 'Ciudad' },
]

function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function ClientTableExample() {
  const [rows, setRows] = useState(clientPeople)
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const columns = useMemo<ColumnDef<PersonRow, unknown>[]>(
    () => [
      ...personColumns,
      {
        id: 'actions',
        header: 'Acciones',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            appearance="outlined"
            onClick={() => {
              setRows((current) =>
                current.filter((person) => person.id !== row.original.id),
              )
              setRowSelection((current) => {
                if (!(row.id in current)) {
                  return current
                }
                const next = { ...current }
                delete next[row.id]
                return next
              })
            }}
            size="sm"
            variant="danger"
          >
            Eliminar
          </Button>
        ),
      },
    ],
    [],
  )

  return (
    <div className={styles.tableDemo}>
      <DataTable
        columnVisibility={{
          columns: [
            { id: 'name', label: 'Nombre' },
            { id: 'role', label: 'Rol' },
            { id: 'city', label: 'Ciudad' },
          ],
        }}
        columns={columns}
        data={rows}
        emptyMessage="No quedan personas."
        getRowId={(row) => row.id}
        rowSelection={{
          getRowLabel: (row) => row.name,
          onChange: setRowSelection,
          value: rowSelection,
        }}
        tableLabel="Personas (cliente)"
        toolbar={{
          search: {
            label: 'Filtrar personas',
            placeholder: 'Filtrar por nombre, rol o ciudad…',
          },
        }}
      />
    </div>
  )
}

function ServerTableExample() {
  const [pageIndex, setPageIndex] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [query, setQuery] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [hasError, setHasError] = useState(false)

  const sortedRows = useMemo(() => {
    const normalized = normalizeSearch(query.trim())
    const filtered = serverPeople.filter(
      (person) =>
        normalizeSearch(person.name).includes(normalized) ||
        normalizeSearch(person.role).includes(normalized) ||
        normalizeSearch(person.city).includes(normalized),
    )
    const active = sorting[0]
    if (!active) return filtered
    const key = active.id as 'name' | 'role' | 'city'
    return [...filtered].sort(
      (left, right) =>
        left[key].localeCompare(right[key]) * (active.desc ? -1 : 1),
    )
  }, [query, sorting])

  const pageRows = sortedRows.slice(
    pageIndex * pageSize,
    (pageIndex + 1) * pageSize,
  )
  const pageCount = Math.ceil(sortedRows.length / pageSize)

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    setSorting((current) =>
      typeof updater === 'function' ? updater(current) : updater,
    )
    setPageIndex(0)
  }

  return (
    <div className={styles.tableDemo}>
      <DataTable
        columns={personColumns}
        data={pageRows}
        errorMessage={
          hasError ? 'No se pudo cargar esta página del servidor.' : undefined
        }
        globalFilter={query}
        mode="server"
        onGlobalFilterChange={(value) => {
          setQuery(value)
          setPageIndex(0)
        }}
        onRetry={() => setHasError(false)}
        onSortingChange={handleSortingChange}
        pageCount={pageCount}
        pagination={{
          pageIndex,
          pageSize,
          onPageChange: setPageIndex,
          onPageSizeChange: (size) => {
            setPageSize(size)
            setPageIndex(0)
          },
        }}
        rowCount={sortedRows.length}
        sorting={sorting}
        tableLabel="Personas (servidor)"
        toolbar={{
          actions: (
            <Button
              appearance="outlined"
              onClick={() => setHasError(true)}
              size="sm"
              variant="danger"
            >
              Simular error
            </Button>
          ),
          search: {
            label: 'Buscar en servidor',
            placeholder: 'Buscar en el conjunto remoto…',
          },
        }}
      />
    </div>
  )
}

function CursorTableExample() {
  const [page, setPage] = useState(0)
  const pageSize = 5
  const totalPages = Math.ceil(cursorPeople.length / pageSize)
  const rows = cursorPeople.slice(page * pageSize, (page + 1) * pageSize)

  return (
    <div className={styles.tableDemo}>
      <DataTable
        columns={cursorColumns}
        cursor={{
          hasNext: page < totalPages - 1,
          hasPrevious: page > 0,
          onNext: () => setPage((current) => current + 1),
          onPrevious: () => setPage((current) => current - 1),
        }}
        data={rows}
        mode="cursor"
        tableLabel="Personas (cursor)"
      />
    </div>
  )
}

function VirtualTableExample() {
  return (
    <DataTable
      columns={personColumns}
      data={virtualPeople}
      getRowId={(row) => row.id}
      pageSizeOptions={[100, 1000]}
      tableLabel="Personas (virtual)"
      virtualization={{ estimateRowHeight: 48, maxHeight: 320 }}
    />
  )
}

type DataMode = 'client' | 'server' | 'cursor' | 'virtual'

const dataModes: { label: string; value: DataMode }[] = [
  { label: 'Cliente', value: 'client' },
  { label: 'Servidor', value: 'server' },
  { label: 'Cursor', value: 'cursor' },
  { label: 'Virtualizado', value: 'virtual' },
]

function DataExamples() {
  const [mode, setMode] = useState<DataMode>('client')

  return (
    <div className={styles.tableDemo}>
      <fieldset aria-label="Modo de paginación" className={styles.segmentGroup}>
        {dataModes.map((option) => (
          <button
            aria-pressed={mode === option.value}
            className={styles.segmentOption}
            key={option.value}
            onClick={() => setMode(option.value)}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </fieldset>

      {mode === 'client' ? (
        <ClientTableExample />
      ) : mode === 'server' ? (
        <ServerTableExample />
      ) : mode === 'cursor' ? (
        <CursorTableExample />
      ) : (
        <VirtualTableExample />
      )}
    </div>
  )
}

export function DataExamplesSection() {
  return (
    <section className={styles.section} id="datos">
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Organismos · Data</p>
        <h2 className={styles.sectionTitle}>Tablas con tres paginaciones</h2>
        <p className={styles.sectionLede}>
          TanStack Table v8 en el cliente, páginas controladas por la app o
          navegación por cursor. Los totales solo aparecen cuando se conocen.
        </p>
      </div>

      <div className={styles.tableDemo}>
        <Card
          id="ejemplo-data-table"
          header={
            <ExampleCardHeader
              hint="Orden, filtros, acciones y estados"
              meta={<Badge variant="primary">TanStack v8</Badge>}
              title="DataTable"
            />
          }
        >
          <DataExamples />
        </Card>

        <ComponentExampleCard
          hint="Navegación numérica o por cursor sin totales inventados."
          name="paginator"
          title="Paginator"
        />
      </div>
    </section>
  )
}
