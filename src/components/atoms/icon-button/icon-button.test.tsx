// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IconButton } from '@/components/atoms/icon-button'
import styles from '@/components/atoms/icon-button/icon-button.module.css'

afterEach(cleanup)

describe('IconButton', () => {
  it('requires an accessible label, renders the icon and maps size classes', () => {
    const ref = createRef<HTMLButtonElement>()
    render(
      <IconButton
        aria-label="Cerrar"
        icon={<span aria-hidden="true">×</span>}
        ref={ref}
        size="lg"
      />,
    )

    const button = screen.getByRole('button', { name: 'Cerrar' })
    expect(button).toHaveClass(styles.root, styles.sizeLg)
    expect(button).toContainElement(screen.getByText('×'))
    expect(ref.current).toBe(button)
  })

  it('forwards button variants and click handlers', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <IconButton
        aria-label="Eliminar"
        icon={<span aria-hidden="true">!</span>}
        onClick={onClick}
        variant="danger"
      />,
    )

    const button = screen.getByRole('button', { name: 'Eliminar' })
    await user.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })
})
