// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { EmptyState } from '@/components/molecules/empty-state'

afterEach(cleanup)

describe('EmptyState', () => {
  it('renders a heading, description and action', () => {
    render(
      <EmptyState
        action={<button type="button">Crear proyecto</button>}
        description="Cuando crees uno aparecerá aquí."
        title="Sin proyectos todavía"
      />,
    )

    expect(
      screen.getByRole('heading', { level: 3, name: 'Sin proyectos todavía' }),
    ).toBeVisible()
    expect(screen.getByText('Cuando crees uno aparecerá aquí.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Crear proyecto' })).toBeVisible()
  })

  it('supports a custom heading level', () => {
    render(<EmptyState headingLevel="h2" title="Sin resultados" />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Sin resultados' }),
    ).toBeVisible()
  })

  it('marks the default icon as decorative and allows hiding it', () => {
    const { container, rerender } = render(<EmptyState title="Vacío" />)
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()

    rerender(<EmptyState icon={null} title="Vacío" />)
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull()
  })

  it('accepts compact spacing and a custom icon', () => {
    const { container } = render(
      <EmptyState
        compact
        icon={<span data-testid="icon">i</span>}
        title="Sin datos"
      />,
    )

    expect(container.firstElementChild).toHaveAttribute('data-compact', 'true')
    expect(screen.getByTestId('icon')).toBeInTheDocument()
  })
})
