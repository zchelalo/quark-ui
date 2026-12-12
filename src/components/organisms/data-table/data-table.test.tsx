// @vitest-environment jsdom
import type { ColumnDef } from '@tanstack/react-table'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { DataTable } from '@/components/organisms/data-table'

interface Row {
  id: string
  name: string
  role: string
}

const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: 'name', header: 'Nombre' },
  { accessorKey: 'role', header: 'Rol' },
]

const rows: Row[] = Array.from({ length: 23 }, (_, index) => ({
  id: String(index + 1),
  name: `Persona ${String(index + 1).padStart(2, '0')}`,
  role: 'Diseño',
}))

afterEach(cleanup)

describe('DataTable', () => {
  it('paginates 23 client rows as 10, 10 and 3', async () => {
    const user = userEvent.setup()
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        tableLabel="Personas"
      />,
    )

    const table = screen.getByRole('table', { name: 'Personas' })
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument()
    expect(screen.getByText('23 registros')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getAllByRole('row')).toHaveLength(4)
    expect(screen.getByText('Página 3 de 3')).toBeInTheDocument()
    expect(table).toBeInTheDocument()
  })

  it('sorts, filters and clamps the page after the data shrinks', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        tableLabel="Personas"
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Nombre' }))
    expect(
      screen.getByRole('columnheader', { name: 'Nombre' }),
    ).toHaveAttribute('aria-sort', 'ascending')
    expect(screen.getByRole('row', { name: /Persona 01/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Página 3 de 3')).toBeInTheDocument()

    rerender(
      <DataTable
        columns={columns}
        data={rows.slice(0, 20)}
        getRowId={(row) => row.id}
        tableLabel="Personas"
      />,
    )
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(11)

    rerender(
      <DataTable
        columns={columns}
        data={rows.slice(0, 20)}
        getRowId={(row) => row.id}
        globalFilter="Persona 20"
        tableLabel="Personas"
      />,
    )
    expect(screen.getAllByRole('row')).toHaveLength(2)
  })

  it('keeps an explicit empty state', () => {
    render(
      <DataTable
        columns={columns}
        data={[]}
        emptyMessage="Sin personas."
        tableLabel="Personas"
      />,
    )

    expect(screen.getByText('Sin personas.')).toBeInTheDocument()
    expect(screen.getByText('0 registros')).toBeInTheDocument()
  })
})
