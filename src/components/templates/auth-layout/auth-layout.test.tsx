// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AuthLayout } from '@/components/templates/auth-layout'

afterEach(cleanup)

describe('AuthLayout', () => {
  it('renders intro and content slots inside main by default', () => {
    render(
      <AuthLayout intro={<h2>Bienvenida</h2>}>
        <h3>Inicia sesión</h3>
      </AuthLayout>,
    )

    const main = screen.getByRole('main')
    expect(main).toContainElement(
      screen.getByRole('heading', { name: 'Bienvenida' }),
    )
    expect(main).toContainElement(
      screen.getByRole('heading', { name: 'Inicia sesión' }),
    )
  })

  it('supports a single column without intro and embedding as a div', () => {
    const { rerender } = render(
      <AuthLayout as="div" fullHeight={false}>
        <p>Acceso</p>
      </AuthLayout>,
    )

    expect(screen.queryByRole('main')).not.toBeInTheDocument()
    expect(screen.getByText('Acceso')).toBeInTheDocument()

    rerender(
      <AuthLayout>
        <p>Acceso</p>
      </AuthLayout>,
    )
    expect(screen.getByRole('main')).toBeInTheDocument()
  })
})
