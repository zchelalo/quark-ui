// @vitest-environment jsdom
import {
  cleanup,
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Select } from '@/components/molecules/select'

afterEach(cleanup)

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver =
  ResizeObserverMock as unknown as typeof ResizeObserver
HTMLElement.prototype.scrollIntoView = vi.fn()

const cities = [
  { label: 'Bogotá', value: 'bogota' },
  { label: 'Medellín', value: 'medellin' },
]

describe('Select', () => {
  it('forwards a stable trigger ref without reconnecting it on renders', async () => {
    const user = userEvent.setup()
    const currentRef = createRef<HTMLButtonElement>()
    const callbackRef = vi.fn((node: HTMLButtonElement | null) => {
      currentRef.current = node
    })

    const { unmount } = render(
      <Select
        aria-label="Ciudad"
        options={cities}
        ref={callbackRef}
        searchMode="local"
      />,
    )

    const trigger = screen.getByRole('combobox', { name: 'Ciudad' })
    expect(currentRef.current).toBe(trigger)
    expect(callbackRef).toHaveBeenCalledTimes(1)
    expect(callbackRef).toHaveBeenLastCalledWith(trigger)

    callbackRef.mockClear()
    await user.click(trigger)

    const searchbox = screen.getByRole('searchbox', {
      name: 'Buscar opciones',
    })
    await waitFor(() => expect(searchbox).toHaveFocus())
    await user.type(searchbox, 'med')

    expect(searchbox).toHaveValue('med')
    expect(searchbox).toHaveFocus()
    expect(currentRef.current).toBe(trigger)
    expect(callbackRef).not.toHaveBeenCalled()

    unmount()
    expect(callbackRef).toHaveBeenCalledTimes(1)
    expect(callbackRef).toHaveBeenLastCalledWith(null)
    expect(currentRef.current).toBeNull()
  })

  it('forwards object refs to the trigger button', () => {
    const ref = createRef<HTMLButtonElement>()

    render(<Select aria-label="Ciudad" options={cities} ref={ref} />)

    expect(ref.current).toBe(screen.getByRole('combobox', { name: 'Ciudad' }))
  })

  it('skips disabled options with Home and End and preserves search editing', async () => {
    const user = userEvent.setup()
    render(
      <Select
        aria-label="Ciudad"
        options={[
          { disabled: true, label: 'Primera', value: '1' },
          { label: 'Segunda', value: '2' },
          { label: 'Tercera', value: '3' },
          { disabled: true, label: 'Última', value: '4' },
        ]}
        searchMode="local"
      />,
    )
    const trigger = screen.getByRole('combobox', { name: 'Ciudad' })
    await user.click(trigger)

    expect(trigger.getAttribute('aria-activedescendant')).toMatch(/-option-1$/)
    fireEvent.keyDown(trigger, { key: 'End' })
    expect(trigger.getAttribute('aria-activedescendant')).toMatch(/-option-2$/)
    fireEvent.keyDown(trigger, { key: 'Home' })
    expect(trigger.getAttribute('aria-activedescendant')).toMatch(/-option-1$/)

    const search = screen.getByRole('searchbox', { name: 'Buscar opciones' })
    const event = createEvent.keyDown(search, { key: 'End' })
    fireEvent(search, event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('invokes remote retry without arguments and returns focus to search', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const baseProps = {
      'aria-label': 'Ciudad',
      onRetry,
      onSearchChange: () => undefined,
      options: [],
      searchMode: 'remote' as const,
      searchValue: 'error',
    }

    const { rerender } = render(<Select {...baseProps} isError />)

    await user.click(screen.getByRole('combobox', { name: 'Ciudad' }))
    expect(
      screen.getByText('No se pudieron cargar las opciones.'),
    ).toBeVisible()
    const search = screen.getByRole('searchbox', { name: 'Buscar opciones' })
    await waitFor(() => expect(search).toHaveFocus())
    await user.tab()
    const retry = screen.getByRole('button', { name: 'Reintentar' })
    expect(retry).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onRetry.mock.calls).toEqual([[]])
    expect(search).toHaveFocus()

    rerender(<Select {...baseProps} isLoading />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando opciones…')
    expect(search).toHaveFocus()
  })

  it('invokes remote retry without arguments while preserving options', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <Select
        aria-label="Ciudad"
        isError
        onRetry={onRetry}
        onSearchChange={() => undefined}
        options={[{ label: 'Ada', value: 'ada' }]}
        searchMode="remote"
        searchValue=""
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Ciudad' }))
    expect(screen.getByRole('option', { name: 'Ada' })).toBeVisible()
    const retry = screen.getByRole('button', { name: 'Reintentar' })
    expect(
      screen.getByRole('listbox', { name: 'Ciudad' }),
    ).not.toContainElement(retry)

    await user.click(retry)

    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(onRetry.mock.calls).toEqual([[]])
  })

  it('omits the retry button when no handler is provided', async () => {
    const user = userEvent.setup()

    render(
      <Select
        aria-label="Ciudad"
        isError
        onSearchChange={() => undefined}
        options={[]}
        searchMode="remote"
        searchValue="error"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Ciudad' }))

    expect(
      screen.getByText('No se pudieron cargar las opciones.'),
    ).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument()
  })
})
