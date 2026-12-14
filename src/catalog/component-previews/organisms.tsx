import type { ColumnDef } from '@tanstack/react-table'
import { useState } from 'react'
import { Paginator } from '@/components/molecules/paginator'
import { DataTable } from '@/components/organisms/data-table'

interface PreviewPerson {
  id: string
  name: string
  role: string
}

const columns: ColumnDef<PreviewPerson, unknown>[] = [
  { accessorKey: 'name', header: 'Nombre' },
  { accessorKey: 'role', header: 'Rol' },
]

const data: PreviewPerson[] = [
  { id: '1', name: 'Ada Lovelace', role: 'Diseño' },
  { id: '2', name: 'Grace Hopper', role: 'Frontend' },
  { id: '3', name: 'Alan Turing', role: 'Producto' },
]

function PaginatorPreview() {
  const [page, setPage] = useState(0)
  const pageCount = 3

  return (
    <Paginator
      hasNext={page < pageCount - 1}
      hasPrevious={page > 0}
      onNext={() => setPage((current) => Math.min(current + 1, pageCount - 1))}
      onPrevious={() => setPage((current) => Math.max(current - 1, 0))}
      pageCount={pageCount}
      pageIndex={page}
      pageLabel={(pageNumber, total) => `Muestra ${pageNumber} de ${total}`}
      justifyContent="start"
      nextLabel="Avanzar"
      previousLabel="Retroceder"
      rowCount={24}
      rowCountLabel={(count) => `${count} ejemplos`}
    />
  )
}

function DataTablePreview() {
  return (
    <DataTable columns={columns} data={data} tableLabel="Personas de ejemplo" />
  )
}

export const organismPreviews = {
  paginator: PaginatorPreview,
  'data-table': DataTablePreview,
}
