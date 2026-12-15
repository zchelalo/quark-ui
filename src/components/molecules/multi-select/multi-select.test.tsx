// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MultiSelect } from '@/components/molecules/multi-select'

afterEach(cleanup)

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver =
  ResizeObserverMock as unknown as typeof ResizeObserver

const options = [
  { label: 'Diseño', value: 'design' },
  { label: 'Frontend', value: 'frontend' },
  { disabled: true, label: 'Datos', value: 'data' },
  { label: 'Producto', value: 'product' },
]

function Example({
  onChange,
  searchMode = 'none',
}: {
  onChange?: (values: string[]) => void
  searchMode?: 'none' | 'local'
}) {
  return (
    <MultiSelect
      label="Equipo"
      onChange={onChange}
      options={options}
      searchMode={searchMode}
    />
  )
}

describe('MultiSelect', () => {
  it('opens a multiselect listbox and toggles options', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('button', { name: /^Equipo:/ })
    await user.click(trigger)

    const listbox = screen.getByRole('listbox', { name: 'Equipo' })
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true')
    const design = screen.getByRole('option', { name: 'Diseño' })
    const frontend = screen.getByRole('option', { name: 'Frontend' })
    expect(design).toHaveFocus()

    await user.click(design)
    expect(design).toHaveAttribute('aria-selected', 'true')
    expect(trigger).toHaveAccessibleName('Equipo: 1 seleccionado')

    await user.click(frontend)
    expect(trigger).toHaveAccessibleName('Equipo: 2 seleccionados')

    await user.click(design)
    expect(design).toHaveAttribute('aria-selected', 'false')
    expect(trigger).toHaveAccessibleName('Equipo: 1 seleccionado')
  })

  it('removes selected values from their tags', async () => {
    const user = userEvent.setup()
    render(<Example />)

    await user.click(screen.getByRole('button', { name: /^Equipo:/ }))
    await user.click(screen.getByRole('option', { name: 'Diseño' }))

    await user.click(screen.getByRole('button', { name: 'Quitar Diseño' }))
    expect(
      screen.getByRole('button', { name: /^Equipo:/ }),
    ).toHaveAccessibleName('Equipo: Elige opciones')
  })

  it('focuses local search and moves to the first option with ArrowDown', async () => {
    const user = userEvent.setup()
    render(<Example searchMode="local" />)

    await user.click(screen.getByRole('button', { name: /^Equipo:/ }))
    const search = screen.getByRole('searchbox', { name: 'Buscar opciones' })
    await waitFor(() => expect(search).toHaveFocus())

    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('option', { name: 'Diseño' })).toHaveFocus()
  })

  it('navigates with the keyboard and closes with Escape', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('button', { name: /^Equipo:/ })
    await user.click(trigger)
    expect(screen.getByRole('option', { name: 'Diseño' })).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('option', { name: 'Frontend' })).toHaveFocus()
    await user.keyboard(' ')
    expect(screen.getByRole('option', { name: 'Frontend' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    await user.keyboard('{End}')
    expect(screen.getByRole('option', { name: 'Producto' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('filters locally and skips disabled options', async () => {
    const user = userEvent.setup()
    render(<Example searchMode="local" />)

    await user.click(screen.getByRole('button', { name: /^Equipo:/ }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Buscar opciones' }),
      'fro',
    )
    expect(screen.getAllByRole('option')).toHaveLength(1)
    expect(screen.getByRole('option', { name: 'Frontend' })).toBeVisible()
  })

  it('reports controlled changes and form values', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <div>
        <MultiSelect
          label="Equipo"
          name="team"
          onChange={onChange}
          options={options}
        />
      </div>,
    )

    await user.click(screen.getByRole('button', { name: /^Equipo:/ }))
    await user.click(screen.getByRole('option', { name: 'Diseño' }))

    expect(onChange).toHaveBeenCalledWith(['design'])
    const hidden =
      document.querySelector<HTMLInputElement>('input[name="team"]')
    expect(hidden?.value).toBe('design')
  })
})
