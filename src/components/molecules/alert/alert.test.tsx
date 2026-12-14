// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Alert } from '@/components/molecules/alert'

afterEach(cleanup)

describe('Alert', () => {
  it('exposes the message with a status role by default', () => {
    render(
      <Alert title="Cambios guardados">
        El perfil se actualizó correctamente.
      </Alert>,
    )

    const alert = screen.getByRole('status')
    expect(alert).toHaveTextContent('Cambios guardados')
    expect(alert).toHaveTextContent('El perfil se actualizó correctamente.')
    expect(alert).toHaveAttribute('data-variant', 'info')
  })

  it('supports an assertive role and a custom variant', () => {
    render(
      <Alert role="alert" title="No se pudo guardar" variant="danger">
        Revisa los campos marcados.
      </Alert>,
    )

    expect(screen.getByRole('alert')).toHaveAttribute('data-variant', 'danger')
  })

  it('renders actions and dismisses itself', async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()
    render(
      <Alert
        actions={<button type="button">Reintentar</button>}
        dismissible
        onDismiss={onDismiss}
        title="Sin conexión"
      >
        No se pudo cargar la lista.
      </Alert>,
    )

    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Cerrar aviso' }))

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('accepts a custom icon and hides the dismiss control by default', () => {
    render(
      <Alert icon={<span data-testid="custom-icon">i</span>} title="Aviso">
        Contenido
      </Alert>,
    )

    expect(screen.getByTestId('custom-icon')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Cerrar aviso' }),
    ).not.toBeInTheDocument()
  })
})
