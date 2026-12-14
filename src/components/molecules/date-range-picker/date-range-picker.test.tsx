// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DateRangePicker } from '@/components/molecules/date-range-picker'
import type { DateRange } from '@/components/molecules/date-range-picker/types'

afterEach(cleanup)

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver =
  ResizeObserverMock as unknown as typeof ResizeObserver

const start = new Date(2026, 0, 15)

function Example({
  defaultValue = { start, end: null },
  dropdowns = 'both',
  max,
  min,
  name,
  onChange,
}: {
  defaultValue?: DateRange
  dropdowns?: 'both' | 'month' | 'year' | 'none'
  max?: Date
  min?: Date
  name?: string
  onChange?: (range: DateRange) => void
} = {}) {
  return (
    <DateRangePicker
      defaultValue={defaultValue}
      dropdowns={dropdowns}
      label="Estancia"
      max={max}
      min={min}
      name={name}
      onChange={onChange}
    />
  )
}

describe('DateRangePicker', () => {
  it('selects start and end and closes with a complete range', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Example onChange={onChange} />)

    const trigger = screen.getByRole('button', { name: /^Estancia:/ })
    await user.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Estancia' })
    expect(dialog).toBeVisible()
    expect(screen.getByRole('table', { name: /enero de 2026/i })).toBeVisible()

    await user.click(
      document.querySelector('[data-date="2026-01-20"]') as Element,
    )

    expect(onChange).toHaveBeenCalledWith({
      start: new Date(2026, 0, 15),
      end: new Date(2026, 0, 20),
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAccessibleName(/15 ene 2026 – 20 ene 2026/)
  })

  it('starts again after a complete range and completes the next one', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Example
        defaultValue={{
          start: new Date(2026, 0, 15),
          end: new Date(2026, 0, 20),
        }}
        onChange={onChange}
      />,
    )

    const trigger = screen.getByRole('button', { name: /^Estancia:/ })
    await user.click(trigger)
    await user.click(
      document.querySelector('[data-date="2026-01-12"]') as Element,
    )
    expect(screen.getByRole('dialog')).toBeVisible()
    expect(onChange).toHaveBeenLastCalledWith({
      start: new Date(2026, 0, 12),
      end: null,
    })

    await user.click(
      document.querySelector('[data-date="2026-01-18"]') as Element,
    )
    expect(onChange).toHaveBeenLastCalledWith({
      start: new Date(2026, 0, 12),
      end: new Date(2026, 0, 18),
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('swaps reversed endpoints', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Example onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: /^Estancia:/ }))
    await user.click(
      document.querySelector('[data-date="2026-01-10"]') as Element,
    )
    expect(onChange).toHaveBeenLastCalledWith({
      start: new Date(2026, 0, 10),
      end: new Date(2026, 0, 15),
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('supports keyboard navigation, month changes and Escape', async () => {
    const user = userEvent.setup()
    render(<Example dropdowns="none" />)

    await user.click(screen.getByRole('button', { name: /^Estancia:/ }))
    expect(document.querySelector('[data-date="2026-01-15"]')).toHaveFocus()

    await user.keyboard('{ArrowRight}')
    expect(document.querySelector('[data-date="2026-01-16"]')).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(document.querySelector('[data-date="2026-01-23"]')).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(
      screen.getByRole('table', { name: /febrero de 2026/i }),
    ).toBeVisible()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('disables dates outside min and max', async () => {
    const user = userEvent.setup()
    render(<Example max={new Date(2026, 0, 20)} min={new Date(2026, 0, 10)} />)

    await user.click(screen.getByRole('button', { name: /^Estancia:/ }))

    expect(document.querySelector('[data-date="2026-01-09"]')).toBeDisabled()
    expect(
      document.querySelector('[data-date="2026-01-10"]'),
    ).not.toBeDisabled()
    expect(
      document.querySelector('[data-date="2026-01-20"]'),
    ).not.toBeDisabled()
    expect(document.querySelector('[data-date="2026-01-21"]')).toBeDisabled()
  })

  it('renders form values and clears the range', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Example
        defaultValue={{
          start: new Date(2026, 0, 10),
          end: new Date(2026, 0, 15),
        }}
        name="stay"
        onChange={onChange}
      />,
    )

    expect(
      document.querySelector<HTMLInputElement>('input[name="stay-start"]')
        ?.value,
    ).toBe('2026-01-10')
    expect(
      document.querySelector<HTMLInputElement>('input[name="stay-end"]')?.value,
    ).toBe('2026-01-15')

    await user.click(screen.getByRole('button', { name: /^Estancia:/ }))
    await user.click(screen.getByRole('button', { name: 'Limpiar' }))
    expect(onChange).toHaveBeenLastCalledWith({ start: null, end: null })
    expect(screen.getByRole('dialog')).toBeVisible()
  })
})
