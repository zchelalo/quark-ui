// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RadioGroup, RadioGroupItem } from '@/components/molecules/radio-group'

afterEach(cleanup)

function Example({
  disabled = false,
  onValueChange,
}: {
  disabled?: boolean
  onValueChange?: (value: string) => void
} = {}) {
  return (
    <RadioGroup
      defaultValue="monthly"
      disabled={disabled}
      label="Plan"
      onValueChange={onValueChange}
    >
      <RadioGroupItem
        description="Facturación mensual."
        label="Mensual"
        value="monthly"
      />
      <RadioGroupItem
        description="Dos meses gratis."
        label="Anual"
        value="yearly"
      />
      <RadioGroupItem label="Empresa" value="enterprise" />
    </RadioGroup>
  )
}

describe('RadioGroup', () => {
  it('renders a labelled group with native radios', () => {
    render(<Example />)

    expect(screen.getByRole('group', { name: 'Plan' })).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(screen.getByRole('radio', { name: 'Mensual' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Anual' })).not.toBeChecked()
  })

  it('selects an option and reports the change', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<Example onValueChange={onValueChange} />)

    await user.click(screen.getByRole('radio', { name: 'Anual' }))

    expect(screen.getByRole('radio', { name: 'Anual' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Mensual' })).not.toBeChecked()
    expect(onValueChange).toHaveBeenCalledWith('yearly')
  })

  it('connects descriptions through aria-describedby', () => {
    render(<Example />)

    const annual = screen.getByRole('radio', { name: 'Anual' })
    const descriptionId = annual.getAttribute('aria-describedby')
    expect(descriptionId).toBeTruthy()
    expect(document.getElementById(descriptionId ?? '')).toHaveTextContent(
      'Dos meses gratis.',
    )
  })

  it('disables every option with the group flag', () => {
    render(<Example disabled />)

    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled()
    }
  })

  it('keeps radio names unique across groups', () => {
    render(
      <>
        <Example />
        <Example />
      </>,
    )

    const names = new Set(
      screen.getAllByRole('radio').map((radio) => radio.getAttribute('name')),
    )
    expect(names.size).toBe(2)
  })
})
