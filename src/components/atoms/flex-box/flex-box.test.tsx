// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { FlexBox } from '@/components/atoms/flex-box'
import styles from '@/components/atoms/flex-box/flex-box.module.css'

afterEach(cleanup)

describe('FlexBox', () => {
  it('applies layout and spacing classes', () => {
    render(
      <FlexBox
        alignItems="center"
        data-testid="flex"
        direction="column"
        gap={4}
        justifyContent="spaceBetween"
        padding={2}
        wrap="wrap"
      />,
    )

    const flex = screen.getByTestId('flex')
    expect(flex).toHaveClass(styles.root)
    expect(flex).toHaveClass(styles.directionColumn)
    expect(flex).toHaveClass(styles.alignCenter)
    expect(flex).toHaveClass(styles.justifySpaceBetween)
    expect(flex).toHaveClass(styles.wrapWrap)
    expect(flex).toHaveClass(styles.gap4)
    expect(flex).toHaveClass(styles.padding2)
  })

  it('preserves consumer style instead of rewriting spacing inline', () => {
    render(<FlexBox data-testid="flex" gap={2} style={{ color: 'red' }} />)

    const flex = screen.getByTestId('flex')
    expect(flex.style.color).toBe('red')
    expect(flex.getAttribute('style')).not.toContain('gap')
  })

  it('passes control surfaces through to Box', () => {
    render(<FlexBox controlSurface="onSurface" data-testid="flex" />)

    expect(screen.getByTestId('flex').className).not.toBe(styles.root)
  })
})
