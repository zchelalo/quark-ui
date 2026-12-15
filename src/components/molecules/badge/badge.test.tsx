// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Badge } from '@/components/molecules/badge'
import styles from '@/components/molecules/badge/badge.module.css'

afterEach(cleanup)

describe('Badge', () => {
  it('renders label, icon and maps the variant to its class', () => {
    const ref = createRef<HTMLElement>()
    render(
      <Badge
        icon={<span data-testid="badge-icon">★</span>}
        ref={ref}
        variant="success"
      >
        Activo
      </Badge>,
    )

    const badge = screen.getByText('Activo')
    expect(badge).toHaveClass(styles.root, styles.variantSuccess)
    expect(badge).toContainElement(screen.getByTestId('badge-icon'))
    expect(ref.current).toBe(badge)
  })

  it('keeps native attributes and defaults to the neutral variant', () => {
    render(
      <Badge data-testid="badge" title="Estado">
        Neutro
      </Badge>,
    )

    const badge = screen.getByTestId('badge')
    expect(badge).toHaveClass(styles.variantDefault)
    expect(badge).toHaveAttribute('title', 'Estado')
  })
})
