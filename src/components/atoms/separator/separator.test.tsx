// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Separator } from '@/components/atoms/separator'
import styles from '@/components/atoms/separator/separator.module.css'

afterEach(cleanup)

describe('Separator', () => {
  it('defaults to a horizontal separator with medium spacing', () => {
    const ref = createRef<HTMLHRElement>()
    render(<Separator ref={ref} />)

    const separator = screen.getByRole('separator')
    expect(separator).toHaveClass(
      styles.root,
      styles.orientationHorizontal,
      styles.spacingMd,
    )
    expect(separator).toHaveAttribute('aria-orientation', 'horizontal')
    expect(ref.current).toBe(separator)
  })

  it('supports vertical orientation, spacing and custom classes', () => {
    render(
      <Separator
        className="custom-separator"
        data-testid="vertical"
        orientation="vertical"
        spacing="lg"
      />,
    )

    const separator = screen.getByTestId('vertical')
    expect(separator).toHaveClass(
      styles.orientationVertical,
      styles.spacingLg,
      'custom-separator',
    )
    expect(separator).toHaveAttribute('aria-orientation', 'vertical')
  })
})
