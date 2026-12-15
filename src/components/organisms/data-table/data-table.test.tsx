// @vitest-environment jsdom
import type { ColumnDef } from '@tanstack/react-table'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver =
  ResizeObserverMock as unknown as typeof ResizeObserver

afterEach(cleanup)

function RenderToolbarTable() {
  return render(
    <DataTable
      columnVisibility={{
        columns: [
          { id: 'name', label: 'Nombre' },
          { id: 'role', label: 'Rol' },
          { id: 'city', label: 'Ciudad' },
        ],
      }}
      columns={[
        { accessorKey: 'name', header: 'Nombre' },
        { accessorKey: 'role', header: 'Rol' },
        { accessorKey: 'city', header: 'Ciudad' },
      ]}
      data={[
        { city: 'Bogotá', id: '1', name: 'Ana', role: 'Diseño' },
        { city: 'Lima', id: '2', name: 'Luis', role: 'Frontend' },
      ]}
      tableLabel="Personas"
    />,
  )
}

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
  it('virtualizes large client pages and can show all rows without losing pagination', async () => {
    const user = userEvent.setup()
    const largeRows: Row[] = Array.from({ length: 60 }, (_, index) => ({
      id: String(index + 1),
      name: `Persona ${String(index + 1).padStart(2, '0')}`,
      role: 'Diseño',
    }))
    render(
      <DataTable
        columns={columns}
        data={largeRows}
        getRowId={(row) => row.id}
        pageSizeOptions={[60]}
        tableLabel="Personas"
        virtualization={{ estimateRowHeight: 48, maxHeight: 320 }}
      />,
    )

    const region = screen.getByRole('region', {
      name: 'Personas: área desplazable',
    })
    expect(region).toHaveStyle({ maxHeight: '320px' })
    expect(region).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('table', { name: 'Personas' })).toHaveAttribute(
      'aria-rowcount',
      '61',
    )

    await user.click(
      screen.getByRole('button', { name: 'Mostrar todas las filas' }),
    )
    expect(
      screen.getByRole('button', { name: 'Volver a la vista virtual' }),
    ).toBeVisible()
    expect(screen.getByText('Página 1 de 1')).toBeInTheDocument()
    expect(screen.getByText('60 registros')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(61)

    await user.click(
      screen.getByRole('button', { name: 'Volver a la vista virtual' }),
    )
    expect(
      screen.getByRole('button', { name: 'Mostrar todas las filas' }),
    ).toBeVisible()
    expect(screen.getByRole('table', { name: 'Personas' })).toHaveAttribute(
      'aria-rowcount',
      '61',
    )
  })

  it('keeps virtualization off for small pages, selection and remote modes', async () => {
    const largeRows: Row[] = Array.from({ length: 60 }, (_, index) => ({
      id: String(index + 1),
      name: `Persona ${String(index + 1).padStart(2, '0')}`,
      role: 'Diseño',
    }))
    const { rerender } = render(
      <DataTable
        columns={columns}
        data={largeRows.slice(0, 10)}
        getRowId={(row) => row.id}
        pageSizeOptions={[60]}
        tableLabel="Personas"
        virtualization={{ maxHeight: 320 }}
      />,
    )
    expect(
      screen.queryByRole('button', { name: 'Mostrar todas las filas' }),
    ).not.toBeInTheDocument()

    rerender(
      <DataTable
        columns={columns}
        data={largeRows}
        getRowId={(row) => row.id}
        pageSizeOptions={[60]}
        rowSelection={{}}
        tableLabel="Personas"
        virtualization={{ maxHeight: 320 }}
      />,
    )
    expect(
      screen.queryByRole('button', { name: 'Mostrar todas las filas' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Personas: área desplazable' }),
    ).not.toBeInTheDocument()

    rerender(
      <DataTable
        columns={columns}
        data={largeRows}
        getRowId={(row) => row.id}
        mode="server"
        pageSizeOptions={[60]}
        tableLabel="Personas"
        virtualization={{ maxHeight: 320 }}
      />,
    )
    expect(
      screen.queryByRole('button', { name: 'Mostrar todas las filas' }),
    ).not.toBeInTheDocument()
  })

  it('requires getRowId to enable row selection', () => {
    expect(() =>
      render(
        <DataTable
          columns={columns}
          data={rows}
          rowSelection={{}}
          tableLabel="Personas"
        />,
      ),
    ).toThrow('DataTable requiere getRowId para activar la selección de filas.')
  })

  it('selects eligible rows per page and preserves off-page selection', async () => {
    const user = userEvent.setup()
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        rowSelection={{
          canSelect: (row) => row.name !== 'Persona 02',
          getRowLabel: (row) => row.name,
        }}
        tableLabel="Personas"
      />,
    )

    const headerCheckbox = screen.getByRole('checkbox', {
      name: 'Seleccionar todas las filas elegibles de esta página',
    })
    expect(headerCheckbox).not.toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'Seleccionar Persona 02' }),
    ).toBeDisabled()

    await user.click(headerCheckbox)
    expect(headerCheckbox).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'Seleccionar Persona 02' }),
    ).not.toBeChecked()
    expect(screen.getByText('9 filas seleccionadas')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('9 filas seleccionadas')).toBeInTheDocument()
    await user.click(
      screen.getByRole('checkbox', { name: 'Seleccionar Persona 11' }),
    )
    expect(screen.getByText('10 filas seleccionadas')).toBeInTheDocument()

    const pageHeader = screen.getByRole('checkbox', {
      name: 'Seleccionar todas las filas elegibles de esta página',
    })
    expect(pageHeader).not.toBeChecked()
    expect((pageHeader as HTMLInputElement).indeterminate).toBe(true)

    await user.click(pageHeader)
    expect(screen.getByText('19 filas seleccionadas')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(
      screen.getByRole('checkbox', { name: 'Seleccionar Persona 01' }),
    ).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'Seleccionar Persona 02' }),
    ).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Limpiar selección' }))
    expect(screen.queryByText(/fila seleccionada/)).not.toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: 'Seleccionar Persona 01' }),
    ).not.toBeChecked()
  })

  it('supports controlled selection and default row labels', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <DataTable
        columns={columns}
        data={rows.slice(0, 2)}
        getRowId={(row) => row.id}
        rowSelection={{ onChange, value: { '1': true } }}
        tableLabel="Personas"
      />,
    )

    expect(screen.getByText('1 fila seleccionada')).toBeInTheDocument()
    const second = screen.getByRole('checkbox', {
      name: 'Seleccionar fila 2',
    })
    await user.click(second)
    expect(onChange).toHaveBeenLastCalledWith({ '1': true, '2': true })
    expect(second).not.toBeChecked()
  })

  it('locks selection while refreshing and while cursor navigation is pending', () => {
    const { rerender } = render(
      <DataTable
        columns={columns}
        data={rows.slice(0, 2)}
        getRowId={(row) => row.id}
        loading
        rowSelection={{ defaultValue: { '1': true } }}
        tableLabel="Personas"
      />,
    )

    expect(screen.getByText('1 fila seleccionada')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Limpiar selección' }),
    ).toBeDisabled()
    for (const checkbox of screen.getAllByRole('checkbox')) {
      expect(checkbox).toBeDisabled()
    }
    expect(
      screen.getByRole('checkbox', { name: 'Seleccionar fila 1' }),
    ).toBeChecked()

    rerender(
      <DataTable
        columns={columns}
        cursor={{
          hasNext: true,
          hasPrevious: false,
          isPending: true,
          onNext: vi.fn(),
          onPrevious: vi.fn(),
        }}
        data={rows.slice(0, 2)}
        getRowId={(row) => row.id}
        mode="cursor"
        rowSelection={{ defaultValue: { '1': true } }}
        tableLabel="Personas"
      />,
    )
    for (const checkbox of screen.getAllByRole('checkbox')) {
      expect(checkbox).toBeDisabled()
    }
  })

  it('does not count the selection column when guarding visible data columns', async () => {
    const user = userEvent.setup()
    render(
      <DataTable
        columnVisibility={{
          columns: [
            { id: 'name', label: 'Nombre' },
            { id: 'role', label: 'Rol' },
          ],
        }}
        columns={columns}
        data={rows.slice(0, 2)}
        getRowId={(row) => row.id}
        rowSelection={{}}
        tableLabel="Personas"
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Columnas' }))
    await user.click(screen.getByRole('checkbox', { name: 'Rol' }))
    expect(screen.getByRole('checkbox', { name: 'Nombre' })).toBeDisabled()
  })

  it('filters client rows from the toolbar and resets pagination', async () => {
    const user = userEvent.setup()
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        tableLabel="Personas"
        toolbar={{
          search: {
            label: 'Filtrar personas',
            placeholder: 'Filtrar por nombre',
          },
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument()

    const search = screen.getByRole('searchbox', {
      name: 'Filtrar personas',
    })
    await user.type(search, 'Persona 20')
    expect(screen.getByText('Página 1 de 1')).toBeInTheDocument()
    expect(screen.getByText('1 registros')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(2)

    await user.clear(search)
    expect(screen.getByText('23 registros')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(11)
  })

  it('only shows server or cursor search with controlled value and callback', async () => {
    const { rerender } = render(
      <DataTable
        columns={columns}
        data={rows.slice(0, 10)}
        mode="server"
        tableLabel="Personas"
        toolbar={{ search: { label: 'Buscar en servidor' } }}
      />,
    )
    expect(
      screen.queryByRole('searchbox', { name: 'Buscar en servidor' }),
    ).not.toBeInTheDocument()

    const onGlobalFilterChange = vi.fn()
    rerender(
      <DataTable
        columns={columns}
        data={rows.slice(0, 10)}
        globalFilter=""
        mode="server"
        onGlobalFilterChange={onGlobalFilterChange}
        tableLabel="Personas"
        toolbar={{ search: { label: 'Buscar en servidor' } }}
      />,
    )
    const search = screen.getByRole('searchbox', {
      name: 'Buscar en servidor',
    })
    const user = userEvent.setup()
    await user.click(search)
    await user.paste('Ana')
    expect(onGlobalFilterChange).toHaveBeenLastCalledWith('Ana')
    expect(search).toHaveValue('')
  })

  it('hides configured columns while keeping at least one visible', async () => {
    const user = userEvent.setup()
    RenderToolbarTable()
    const table = screen.getByRole('table', { name: 'Personas' })

    expect(screen.getByRole('columnheader', { name: 'Nombre' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Columnas' }))
    const dialog = screen.getByRole('dialog', { name: 'Columnas visibles' })
    expect(dialog).toBeVisible()

    await user.click(screen.getByRole('checkbox', { name: 'Rol' }))
    expect(dialog).toBeVisible()
    expect(
      screen.queryByRole('columnheader', { name: 'Rol' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Diseño')).not.toBeInTheDocument()
    expect(table).toBeVisible()

    await user.click(screen.getByRole('checkbox', { name: 'Ciudad' }))
    const lastCheckbox = screen.getByRole('checkbox', { name: 'Nombre' })
    expect(lastCheckbox).toBeChecked()
    expect(lastCheckbox).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Mostrar todas' }))
    expect(screen.getByRole('checkbox', { name: 'Rol' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Ciudad' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Mostrar todas' })).toBeDisabled()
  })

  it('updates empty and skeleton colspans with hidden leaf columns', async () => {
    const { rerender } = render(
      <DataTable
        columnVisibility={{
          columns: [
            { id: 'name', label: 'Nombre' },
            { id: 'role', label: 'Rol' },
          ],
          defaultValue: { role: false },
        }}
        columns={columns}
        data={[]}
        emptyMessage="Sin personas."
        tableLabel="Personas"
      />,
    )

    expect(screen.getAllByRole('columnheader')).toHaveLength(1)
    expect(screen.getByRole('cell', { name: 'Sin personas.' })).toHaveAttribute(
      'colspan',
      '1',
    )

    rerender(
      <DataTable
        columnVisibility={{
          columns: [
            { id: 'name', label: 'Nombre' },
            { id: 'role', label: 'Rol' },
          ],
          defaultValue: { role: false },
        }}
        columns={columns}
        data={[]}
        loading
        tableLabel="Personas"
      />,
    )
    const bodyRows = screen.getAllByRole('row').slice(1)
    expect(bodyRows).toHaveLength(5)
    for (const row of bodyRows) {
      expect(row.querySelectorAll('td')).toHaveLength(1)
    }
  })

  it('aligns hidden columns with grouped headers and locks enableHiding columns', async () => {
    const user = userEvent.setup()
    const groupedColumns: ColumnDef<Row, unknown>[] = [
      {
        header: 'Identidad',
        columns: [
          { accessorKey: 'name', header: 'Nombre' },
          {
            accessorKey: 'role',
            enableHiding: false,
            header: 'Rol',
          },
        ],
      },
      { accessorKey: 'id', header: 'ID' },
    ]
    const { rerender } = render(
      <DataTable
        columnVisibility={{
          columns: [
            { id: 'name', label: 'Nombre' },
            { id: 'role', label: 'Rol' },
          ],
        }}
        columns={groupedColumns}
        data={rows.slice(0, 2)}
        tableLabel="Equipo"
      />,
    )

    expect(
      screen.getByRole('columnheader', { name: 'Identidad' }),
    ).toHaveAttribute('colspan', '2')
    await user.click(screen.getByRole('button', { name: 'Columnas' }))
    expect(
      screen.queryByRole('checkbox', { name: 'Rol' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('checkbox', { name: 'ID' }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Nombre' }))
    expect(
      screen.getByRole('columnheader', { name: 'Identidad' }),
    ).toHaveAttribute('colspan', '1')
    await user.keyboard('{Escape}')
    expect(
      screen.queryByRole('dialog', { name: 'Columnas visibles' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('columnheader', { name: 'Nombre' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Rol' })).toBeVisible()
    expect(
      screen.getAllByRole('row', { name: /Diseño/ })[0]?.querySelectorAll('td'),
    ).toHaveLength(2)

    rerender(
      <DataTable columns={groupedColumns} data={[]} tableLabel="Equipo" />,
    )
    expect(
      screen.getByRole('cell', { name: 'Sin resultados.' }),
    ).toHaveAttribute('colspan', '3')
  })
})
