// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Breadcrumbs } from '@/components/molecules/breadcrumbs'

afterEach(cleanup)

describe('Breadcrumbs', () => {
  it('renders navigation links and marks the current page', () => {
    render(
      <Breadcrumbs
        items={[
          { href: '#inicio', label: 'Inicio' },
          { href: '#componentes', label: 'Componentes' },
          { label: 'Breadcrumbs' },
        ]}
      />,
    )

    const nav = screen.getByRole('navigation', { name: 'Migas de pan' })
    expect(nav).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute(
      'href',
      '#inicio',
    )
    expect(
      screen.getByText('Breadcrumbs').closest('[aria-current]'),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('keeps href and current state together on a linked last item', () => {
    render(
      <Breadcrumbs
        items={[
          { href: '#inicio', label: 'Inicio' },
          { href: '#actual', label: 'Actual' },
        ]}
        label="Ruta"
      />,
    )

    expect(screen.getByRole('navigation', { name: 'Ruta' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Actual' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('renders separators as decorative', () => {
    render(
      <Breadcrumbs
        items={[
          { href: '#a', label: 'A' },
          { href: '#b', label: 'B' },
          { label: 'C' },
        ]}
      />,
    )

    const separators = screen
      .getAllByRole('listitem')[0]
      ?.parentElement?.querySelectorAll('[aria-hidden="true"]')
    expect(separators).toHaveLength(2)
  })
})
