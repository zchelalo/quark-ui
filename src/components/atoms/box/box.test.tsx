// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Box } from '@/components/atoms/box'
import styles from '@/components/atoms/box/box.module.css'
import { controlSurfaceClassName } from '@/components/atoms/control-surface/control-surface'

afterEach(cleanup)

describe('Box', () => {
  it('renders the requested semantic element and points the ref at it', () => {
    const ref = createRef<HTMLElement>()

    render(<Box data-testid="box" ref={ref} variant="section" />)

    const box = screen.getByTestId('box')
    expect(box.tagName).toBe('SECTION')
    expect(ref.current).toBe(box)
  })

  it('keeps consumer classes, styles and attributes', () => {
    render(
      <Box
        className="consumer"
        data-state="open"
        style={{ inlineSize: '12rem' }}
        variant="article"
      />,
    )

    const box = screen.getByRole('article')
    expect(box).toHaveClass(styles.root)
    expect(box).toHaveClass('consumer')
    expect(box).toHaveAttribute('data-state', 'open')
    expect(box.style.inlineSize).toBe('12rem')
  })

  it('maps control surfaces to their local CSS class', () => {
    render(<Box controlSurface="onTinted" data-testid="box" />)

    expect(screen.getByTestId('box')).toHaveClass(
      controlSurfaceClassName('onTinted') ?? '',
    )
  })
})
