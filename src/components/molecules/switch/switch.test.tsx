// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Switch } from '@/components/molecules/switch'

afterEach(cleanup)

describe('Switch', () => {
  it('exposes switch state and a description', () => {
    render(
      <Switch
        defaultChecked
        description="Envía un resumen cada semana."
        label="Resumen semanal"
      />,
    )

    const control = screen.getByRole('switch', { name: 'Resumen semanal' })
    expect(control).toBeChecked()
    const descriptionId = control.getAttribute('aria-describedby')
    expect(descriptionId).toBeTruthy()
    expect(document.getElementById(descriptionId ?? '')).toHaveTextContent(
      'Envía un resumen cada semana.',
    )
  })

  it('toggles with pointer and reports the new value', async () => {
    const user = userEvent.setup()
    const onCheckedChange = vi.fn()
    render(<Switch label="Resumen semanal" onCheckedChange={onCheckedChange} />)

    const control = screen.getByRole('switch', { name: 'Resumen semanal' })
    await user.click(screen.getByText('Resumen semanal'))

    expect(control).toBeChecked()
    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('toggles with the keyboard', async () => {
    const user = userEvent.setup()
    render(<Switch label="Modo compacto" />)

    const control = screen.getByRole('switch', { name: 'Modo compacto' })
    control.focus()
    await user.keyboard(' ')

    expect(control).toBeChecked()
  })

  it('honours disabled and controlled checked states', async () => {
    const { rerender } = render(
      <Switch checked={false} disabled label="Modo compacto" />,
    )

    const control = screen.getByRole('switch', { name: 'Modo compacto' })
    expect(control).toBeDisabled()
    expect(control).not.toBeChecked()

    rerender(<Switch checked label="Modo compacto" />)
    expect(control).toBeChecked()
  })
})
