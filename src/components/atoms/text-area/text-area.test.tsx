// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { TextArea } from '@/components/atoms/text-area'
import styles from '@/components/atoms/text-area/text-area.module.css'

afterEach(cleanup)

describe('TextArea', () => {
  it('keeps native attributes and maps size, resize and error classes', () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(
      <TextArea
        controlSize="lg"
        error
        name="notes"
        ref={ref}
        required
        resize="none"
      />,
    )

    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveClass(
      styles.root,
      styles.sizeLg,
      styles.resizeNone,
      styles.isError,
    )
    expect(textarea).toHaveAttribute('name', 'notes')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea).toBeRequired()
    expect(ref.current).toBe(textarea)
  })

  it('accepts text input and respects an explicit aria-invalid value', async () => {
    const user = userEvent.setup()
    render(<TextArea aria-invalid={false} />)

    const textarea = screen.getByRole('textbox')
    await user.type(textarea, 'Hola')
    expect(textarea).toHaveValue('Hola')
    expect(textarea).toHaveAttribute('aria-invalid', 'false')
  })
})
