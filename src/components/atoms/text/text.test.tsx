// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Text } from '@/components/atoms/text'

afterEach(cleanup)

describe('Text', () => {
  it('renders a paragraph with the shared typography classes', () => {
    render(<Text>Contenido</Text>)

    const text = screen.getByText('Contenido')
    expect(text.tagName).toBe('P')
    expect(text).toHaveClass('fontWeightNormal')
    expect(text).toHaveClass('fontSizeSm')
    expect(text).toHaveClass('fontStyleNormal')
  })

  it('supports span, sizes and a forwarded ref', () => {
    const ref = createRef<HTMLElement>()

    render(
      <Text
        ref={ref}
        typographySize="large"
        typographyTextStyle="italic"
        typographyWeight="bold"
        variant="span"
      >
        Detalle
      </Text>,
    )

    const text = screen.getByText('Detalle')
    expect(text.tagName).toBe('SPAN')
    expect(text).toHaveClass('fontSizeLg')
    expect(text).toHaveClass('fontWeightBold')
    expect(text).toHaveClass('fontStyleItalic')
    expect(ref.current).toBe(text)
  })
})
