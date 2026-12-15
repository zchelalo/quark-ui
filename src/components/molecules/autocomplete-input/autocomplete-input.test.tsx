// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AutocompleteInput } from '@/components/molecules/autocomplete-input'

afterEach(cleanup)

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver =
  ResizeObserverMock as unknown as typeof ResizeObserver

const cities = [
  { label: 'Bogotá', value: 'bogota' },
  { description: 'Antioquia', label: 'Medellín', value: 'medellin' },
  { label: 'Ciudad de México', value: 'cdmx' },
]

function Example({
  mode = 'local',
  onSelect,
}: {
  mode?: 'local' | 'remote'
  onSelect?: (option: { label: string; value: string }) => void
}) {
  return (
    <AutocompleteInput
      label="Ciudad"
      mode={mode}
      onSelect={onSelect}
      options={cities}
      placeholder="Busca una ciudad"
    />
  )
}

describe('AutocompleteInput', () => {
  it('filters locally while typing and selects with the keyboard', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<Example onSelect={onSelect} />)

    const input = screen.getByRole('combobox', { name: 'Ciudad' })
    await user.type(input, 'med')

    const listbox = screen.getByRole('listbox', { name: 'Ciudad' })
    expect(listbox).toBeVisible()
    expect(screen.getAllByRole('option')).toHaveLength(1)
    expect(screen.getByRole('option', { name: /Medellín/ })).toBeVisible()

    await user.keyboard('{ArrowDown}')
    const option = screen.getByRole('option', { name: /Medellín/ })
    expect(option).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{Enter}')

    expect(input).toHaveValue('Medellín')
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'medellin' }),
    )
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('keeps remote options and reports loading, error and retry', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const { rerender } = render(
      <AutocompleteInput
        label="Ciudad"
        mode="remote"
        options={cities}
        onRetry={onRetry}
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Ciudad' })
    await user.type(input, 'xyz')
    expect(screen.getAllByRole('option')).toHaveLength(3)

    rerender(
      <AutocompleteInput
        isLoading
        label="Ciudad"
        mode="remote"
        options={[]}
        onRetry={onRetry}
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Cargando opciones…')

    rerender(
      <AutocompleteInput
        errorMessage="No se pudieron cargar."
        label="Ciudad"
        mode="remote"
        options={[]}
        onRetry={onRetry}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudieron cargar.',
    )
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('tabs to retry without arguments and returns focus to input', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onSelect = vi.fn()
    const { rerender } = render(
      <AutocompleteInput
        errorMessage="No se pudo cargar."
        label="Ciudad"
        mode="remote"
        onRetry={onRetry}
        onSelect={onSelect}
        options={[]}
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Ciudad' })
    await user.click(input)
    await user.tab()
    const retry = screen.getByRole('button', { name: 'Reintentar' })
    expect(retry).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onRetry.mock.calls).toEqual([[]])
    expect(input).toHaveFocus()

    rerender(
      <AutocompleteInput
        isLoading
        label="Ciudad"
        mode="remote"
        onRetry={onRetry}
        onSelect={onSelect}
        options={cities}
      />,
    )
    expect(input).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    await user.keyboard('{Enter}')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('clears a stale active descendant when results shrink or empty', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <AutocompleteInput label="Ciudad" mode="remote" options={cities} />,
    )
    const input = screen.getByRole('combobox', { name: 'Ciudad' })

    await user.click(input)
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(input).toHaveAttribute('aria-activedescendant')

    rerender(
      <AutocompleteInput
        label="Ciudad"
        mode="remote"
        options={cities.slice(0, 1)}
      />,
    )
    await waitFor(() =>
      expect(input).not.toHaveAttribute('aria-activedescendant'),
    )
    expect(screen.getByRole('option')).toHaveAttribute('aria-selected', 'false')

    rerender(<AutocompleteInput label="Ciudad" mode="remote" options={[]} />)
    expect(screen.getByText('Sin resultados.')).toBeVisible()
    await user.keyboard('{ArrowDown}')
    expect(input).not.toHaveAttribute('aria-activedescendant')
  })

  it('closes with Escape and restores focus', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const input = screen.getByRole('combobox', { name: 'Ciudad' })
    await user.click(input)
    expect(screen.getByRole('listbox')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(input).toHaveFocus()
  })

  it('shows an empty state and honours a controlled value', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <AutocompleteInput
        label="Ciudad"
        onValueChange={onValueChange}
        options={cities}
        value="sin coincidencias"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Ciudad' })
    expect(input).toHaveValue('sin coincidencias')
    await user.click(input)
    expect(screen.getByText('Sin resultados.')).toBeVisible()

    await user.type(input, '!')
    expect(onValueChange).toHaveBeenCalled()
    expect(input).toHaveValue('sin coincidencias')
  })
})
