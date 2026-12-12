// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Card } from '@/components/molecules/card'
import styles from '@/components/molecules/card/card.module.css'

afterEach(cleanup)

describe('Card', () => {
  it('renders header, content and footer slots', () => {
    render(
      <Card footer={<span>Pie</span>} header={<h2>Perfil</h2>}>
        <p>Contenido</p>
      </Card>,
    )

    expect(screen.getByRole('heading', { name: 'Perfil' })).toBeInTheDocument()
    expect(screen.getByText('Contenido')).toBeInTheDocument()
    expect(screen.getByText('Pie')).toBeInTheDocument()
  })

  it('uses onSurface by default and forwards the ref and attributes', () => {
    const ref = createRef<HTMLElement>()

    render(
      <Card className="consumer" data-state="ready" ref={ref}>
        <p>Contenido</p>
      </Card>,
    )

    const card = screen.getByText('Contenido').parentElement?.parentElement
    expect(card).not.toBeNull()
    expect(card).toHaveClass(styles.root)
    expect(card).toHaveClass('consumer')
    expect(card).toHaveAttribute('data-state', 'ready')
    expect(ref.current).toBe(card)
  })

  it('marks only the visual affordance as clickable', () => {
    render(
      <Card clickable>
        <p>Tarjeta</p>
      </Card>,
    )

    const card = screen.getByText('Tarjeta').parentElement?.parentElement
    expect(card).toHaveClass(styles.isClickable)
  })
})
