// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DashboardLayout } from '@/components/templates/dashboard-layout'

afterEach(cleanup)

const sidebar = {
  navigation: (
    <>
      <a href="#resumen">Resumen</a>
      <a href="#equipo">Equipo</a>
    </>
  ),
  navigationLabel: 'Navegación del panel',
}

describe('DashboardLayout', () => {
  it('renders the sidebar and content in main by default', () => {
    render(
      <DashboardLayout sidebar={sidebar}>
        <h1>Panel de ejemplo</h1>
      </DashboardLayout>,
    )

    const main = screen.getByRole('main')
    expect(main).toContainElement(
      screen.getByRole('heading', { name: 'Panel de ejemplo' }),
    )
    expect(
      screen.getByRole('navigation', { name: 'Navegación del panel' }),
    ).toBeInTheDocument()
  })

  it('can embed its content as a div without nested main landmarks', () => {
    const { rerender } = render(
      <DashboardLayout as="div" sidebar={sidebar}>
        <h2>Contenido incrustado</h2>
      </DashboardLayout>,
    )

    expect(screen.queryByRole('main')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Contenido incrustado' }),
    ).toBeInTheDocument()

    rerender(
      <DashboardLayout fullHeight={false} sidebar={sidebar}>
        <h2>Contenido</h2>
      </DashboardLayout>,
    )
    expect(screen.getByRole('main')).toBeInTheDocument()
  })
})
