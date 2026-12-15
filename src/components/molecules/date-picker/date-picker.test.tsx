// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DatePicker } from '@/components/molecules/date-picker'

afterEach(cleanup)

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver =
  ResizeObserverMock as unknown as typeof ResizeObserver
HTMLElement.prototype.scrollIntoView = vi.fn()

const selected = new Date(2026, 0, 15)

function Example({
  dropdowns = 'both',
  max,
  min,
  onChange,
}: {
  dropdowns?: 'both' | 'month' | 'year' | 'none'
  max?: Date
  min?: Date
  onChange?: (date: Date | null) => void
} = {}) {
  return (
    <DatePicker
      defaultValue={selected}
      dropdowns={dropdowns}
      label="Fecha"
      max={max}
      min={min}
      onChange={onChange}
    />
  )
}

describe('DatePicker', () => {
  it('opens the calendar and selects a day', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Example onChange={onChange} />)

    const trigger = screen.getByRole('button', { name: /^Fecha:/ })
    await user.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Fecha' })
    expect(dialog).toBeVisible()
    expect(screen.getByRole('table', { name: /enero de 2026/i })).toBeVisible()
    expect(document.querySelector('[data-date="2026-01-15"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await user.click(
      document.querySelector('[data-date="2026-01-20"]') as Element,
    )

    expect(onChange).toHaveBeenCalledWith(new Date(2026, 0, 20))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAccessibleName(/20 ene 2026/)
  })

  it('supports keyboard navigation and month changes', async () => {
    const user = userEvent.setup()
    render(<Example dropdowns="none" />)

    await user.click(screen.getByRole('button', { name: /^Fecha:/ }))
    const day15 = document.querySelector(
      '[data-date="2026-01-15"]',
    ) as HTMLElement
    expect(day15).toHaveFocus()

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

  it('disables days outside min and max', async () => {
    const user = userEvent.setup()
    render(<Example max={new Date(2026, 0, 20)} min={new Date(2026, 0, 10)} />)

    await user.click(screen.getByRole('button', { name: /^Fecha:/ }))

    expect(document.querySelector('[data-date="2026-01-09"]')).toBeDisabled()
    expect(
      document.querySelector('[data-date="2026-01-10"]'),
    ).not.toBeDisabled()
    expect(
      document.querySelector('[data-date="2026-01-20"]'),
    ).not.toBeDisabled()
    expect(document.querySelector('[data-date="2026-01-21"]')).toBeDisabled()
  })

  it('renders text month and year when dropdowns are none', async () => {
    const user = userEvent.setup()
    render(<Example dropdowns="none" />)

    await user.click(screen.getByRole('button', { name: /^Fecha:/ }))
    expect(screen.getByText('enero')).toBeVisible()
    expect(screen.getByText('2026')).toBeVisible()
    expect(
      screen.queryByRole('combobox', { name: 'Mes' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: 'Año' }),
    ).not.toBeInTheDocument()
  })

  it('disables months without enabled days', async () => {
    const user = userEvent.setup()
    render(
      <DatePicker
        defaultValue={new Date(2026, 6, 1)}
        dropdowns="both"
        label="Fecha"
        max={new Date(2026, 7, 15)}
        min={new Date(2026, 5, 15)}
      />,
    )

    await user.click(screen.getByRole('button', { name: /^Fecha:/ }))
    await user.click(screen.getByRole('combobox', { name: 'Mes' }))
    expect(screen.getByRole('option', { name: /^enero$/i })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(
      screen.getByRole('option', { name: /^julio$/i }),
    ).not.toHaveAttribute('aria-disabled', 'true')
    expect(
      screen.getByRole('option', { name: /^agosto$/i }),
    ).not.toHaveAttribute('aria-disabled', 'true')
    expect(
      screen.getByRole('option', { name: /^septiembre$/i }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('bounds year options independently for an open-ended interval', async () => {
    const user = userEvent.setup()
    const currentYear = new Date().getFullYear()
    render(
      <DatePicker
        defaultValue={new Date(currentYear, 6, 1)}
        dropdowns="both"
        label="Fecha"
        min={new Date(currentYear - 3, 0, 1)}
      />,
    )

    await user.click(screen.getByRole('button', { name: /^Fecha:/ }))
    await user.click(screen.getByRole('combobox', { name: 'Año' }))
    expect(
      screen.getByRole('option', { name: String(currentYear - 3) }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('option', { name: String(currentYear - 4) }),
    ).not.toBeInTheDocument()
  })

  it('chooses the nearest enabled month when changing year', async () => {
    const user = userEvent.setup()
    render(
      <DatePicker
        defaultValue={new Date(2026, 0, 15)}
        dropdowns="both"
        label="Fecha"
        max={new Date(2026, 1, 20)}
        min={new Date(2025, 10, 10)}
      />,
    )

    await user.click(screen.getByRole('button', { name: /^Fecha:/ }))
    await user.click(screen.getByRole('combobox', { name: 'Año' }))
    await user.click(screen.getByRole('option', { name: '2025' }))

    expect(
      screen.getByRole('table', { name: /noviembre de 2025/i }),
    ).toBeVisible()
    expect(
      document.querySelector('[data-date="2025-11-15"]'),
    ).not.toBeDisabled()
  })

  it('aligns weekday headers with the first day column', async () => {
    const user = userEvent.setup()
    render(<Example />)

    await user.click(screen.getByRole('button', { name: /^Fecha:/ }))
    const headers = Array.from(document.querySelectorAll('thead th abbr')).map(
      (header) => header.textContent,
    )
    const firstDay = document.querySelector(
      'tbody tr:first-child td:first-child button',
    )

    expect(headers).toHaveLength(7)
    expect(headers[0]).toMatch(/^lu/i)
    expect(firstDay).toHaveAccessibleName(/^lunes/i)
  })
})
