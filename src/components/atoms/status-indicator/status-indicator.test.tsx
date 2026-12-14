// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { StatusIndicator } from '@/components/atoms/status-indicator'
import styles from '@/components/atoms/status-indicator/status-indicator.module.css'

afterEach(cleanup)

describe('StatusIndicator', () => {
  it('renders a tone and visible label without a live role', () => {
    render(<StatusIndicator label="Operativo" tone="success" />)

    const label = screen.getByText('Operativo')
    const root = label.parentElement
    expect(root).toHaveAttribute('data-tone', 'success')
    expect(root).not.toHaveAttribute('role')
    expect(label).not.toHaveClass(styles.labelHidden)
  })

  it('keeps the label accessible when only the dot is shown', () => {
    render(<StatusIndicator dotOnly label="Error de conexión" tone="danger" />)

    const label = screen.getByText('Error de conexión')
    expect(label).toHaveClass(styles.labelHidden)
    expect(label.parentElement).toHaveAttribute('data-dot-only', 'true')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
