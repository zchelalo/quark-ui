// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Button } from '@/components/atoms/button'
import styles from '@/components/atoms/button/button.module.css'

afterEach(cleanup)

describe('Button', () => {
  it('defaults to type button and keeps native attributes', () => {
    render(<Button disabled>Enviar</Button>)

    const button = screen.getByRole('button', { name: 'Enviar' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toBeDisabled()
  })

  it('supports submit buttons, refs and clicks', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const ref = createRef<HTMLButtonElement>()

    render(
      <Button onClick={onClick} ref={ref} type="submit">
        Guardar
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Guardar' })
    await user.click(button)

    expect(button).toHaveAttribute('type', 'submit')
    expect(ref.current).toBe(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('maps variant, appearance, size and full width to classes', () => {
    render(
      <Button
        appearance="outlined"
        data-testid="danger-outline"
        fullWidth
        size="lg"
        variant="danger"
      >
        Eliminar
      </Button>,
    )

    const button = screen.getByTestId('danger-outline')
    expect(button).toHaveClass(styles.root)
    expect(button).toHaveClass(styles.variantDanger)
    expect(button).toHaveClass(styles.appearanceOutlined)
    expect(button).toHaveClass(styles.sizeLg)
    expect(button).toHaveClass(styles.fullWidth)
  })

  it('applies the opt-in hover scale without forwarding the prop', () => {
    render(
      <Button data-testid="scaled" scaleOnHover>
        Crecer
      </Button>,
    )

    const button = screen.getByTestId('scaled')
    expect(button).toHaveClass(styles.scaleOnHover)
    expect(button).not.toHaveAttribute('scaleonhover')
  })
})
