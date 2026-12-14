// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Checkbox } from '@/components/atoms/checkbox'
import { Separator } from '@/components/atoms/separator'
import { TextArea } from '@/components/atoms/text-area'

afterEach(cleanup)

describe('form atoms', () => {
  it('renders a native checkbox that can be toggled', () => {
    render(<Checkbox aria-label="Acepto" defaultChecked />)

    expect(screen.getByRole('checkbox', { name: 'Acepto' })).toBeChecked()
  })

  it('exposes the native indeterminate state', () => {
    render(<Checkbox aria-label="Seleccionar página" indeterminate />)
    const checkbox = screen.getByRole('checkbox', {
      name: 'Seleccionar página',
    }) as HTMLInputElement
    expect(checkbox.indeterminate).toBe(true)
  })

  it('marks a textarea as invalid and forwards rows', () => {
    render(<TextArea aria-label="Descripción" error resize="none" rows={5} />)

    const textarea = screen.getByRole('textbox', { name: 'Descripción' })
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea).toHaveAttribute('rows', '5')
  })

  it('renders a semantic separator with orientation', () => {
    render(<Separator orientation="vertical" />)

    expect(screen.getByRole('separator')).toHaveAttribute(
      'aria-orientation',
      'vertical',
    )
  })
})
