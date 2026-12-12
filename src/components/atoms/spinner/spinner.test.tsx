// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { IconButton } from '@/components/atoms/icon-button'
import { Skeleton } from '@/components/atoms/skeleton'
import { Spinner } from '@/components/atoms/spinner'
import { Badge } from '@/components/molecules/badge'
import badgeStyles from '@/components/molecules/badge/badge.module.css'

afterEach(cleanup)

describe('status atoms', () => {
  it('exposes the spinner as a labelled status', () => {
    render(<Spinner label="Cargando perfiles" />)

    expect(
      screen.getByRole('status', { name: 'Cargando perfiles' }),
    ).toBeInTheDocument()
  })

  it('hides the skeleton from assistive technology', () => {
    const { container } = render(<Skeleton variant="circle" />)

    const skeleton = container.firstElementChild
    expect(skeleton).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders a badge variant and an accessible icon button', () => {
    render(
      <>
        <Badge variant="success">Activo</Badge>
        <IconButton aria-label="Añadir" icon={<span>+</span>} />
      </>,
    )

    expect(screen.getByText('Activo')).toHaveClass(badgeStyles.root)
    expect(screen.getByRole('button', { name: 'Añadir' })).toBeInTheDocument()
  })
})
