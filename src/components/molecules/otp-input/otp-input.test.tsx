// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OtpInput } from '@/components/molecules/otp-input'

afterEach(cleanup)

function ControlledExample() {
  const [value, setValue] = useState('1234')
  return (
    <OtpInput label="Código" length={4} onChange={setValue} value={value} />
  )
}

function Example({
  autoFocus = false,
  defaultValue = '',
  description,
  disabled = false,
  error,
  length = 6,
  mode = 'numeric',
  onChange,
  onComplete,
  value,
}: {
  autoFocus?: boolean
  defaultValue?: string
  description?: string
  disabled?: boolean
  error?: string
  length?: number
  mode?: 'numeric' | 'text'
  onChange?: (value: string) => void
  onComplete?: (value: string) => void
  value?: string
}) {
  return (
    <OtpInput
      autoFocus={autoFocus}
      defaultValue={defaultValue}
      description={description}
      disabled={disabled}
      error={error}
      label="Código de verificación"
      length={length}
      mode={mode}
      onChange={onChange}
      onComplete={onComplete}
      value={value}
    />
  )
}

describe('OtpInput', () => {
  it('exposes labelled cells and advances while completing the code', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onComplete = vi.fn()
    render(<Example onChange={onChange} onComplete={onComplete} />)

    expect(
      screen.getByRole('group', { name: 'Código de verificación' }),
    ).toBeInTheDocument()
    const inputs = screen.getAllByRole('textbox')
    expect(inputs).toHaveLength(6)
    expect(inputs[0]).toHaveAccessibleName('Dígito 1 de 6')

    await user.click(inputs[0] as HTMLInputElement)
    await user.keyboard('123456')

    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
    ])
    expect(onChange).toHaveBeenLastCalledWith('123456')
    expect(onComplete).toHaveBeenCalledWith('123456')
    expect(inputs[5]).toHaveFocus()
  })

  it('supports paste, arrows, Home/End and backspace', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(<Example onComplete={onComplete} />)

    const inputs = screen.getAllByRole('textbox')
    await user.click(inputs[0] as HTMLInputElement)
    await user.paste('12a3 45')
    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '',
    ])
    expect(onComplete).not.toHaveBeenCalled()

    await user.keyboard('{Home}')
    expect(inputs[0]).toHaveFocus()
    await user.keyboard('{End}')
    expect(inputs[5]).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(inputs[4]).toHaveFocus()
    await user.keyboard('{Backspace}')
    expect(inputs[4]).toHaveValue('')
    await user.keyboard('{Backspace}')
    expect(inputs[3]).toHaveValue('')
    expect(inputs[3]).toHaveFocus()
  })

  it('filters characters according to mode and renders controlled values', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(<Example onChange={onChange} value="12" />)

    const inputs = screen.getAllByRole('textbox')
    expect(inputs[0]).toHaveValue('1')
    expect(inputs[1]).toHaveValue('2')
    expect(inputs[2]).toHaveValue('')

    await user.click(inputs[2] as HTMLInputElement)
    await user.keyboard('a3')
    expect(onChange).toHaveBeenLastCalledWith('123')
    expect(inputs[2]).toHaveValue('')

    rerender(<Example mode="text" value="AB" />)
    expect(inputs[0]).toHaveValue('A')
    expect(inputs[1]).toHaveValue('B')
  })

  it('keeps positional gaps when clearing a middle cell and accepts autofill', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onComplete = vi.fn()
    render(
      <Example
        defaultValue="1234"
        length={4}
        onChange={onChange}
        onComplete={onComplete}
      />,
    )

    const inputs = screen.getAllByRole('textbox')
    await user.click(inputs[1] as HTMLInputElement)
    await user.keyboard('{Backspace}')
    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '1',
      '',
      '3',
      '4',
    ])
    expect(onChange).toHaveBeenLastCalledWith('134')
    expect(onComplete).not.toHaveBeenCalled()

    await user.click(inputs[1] as HTMLInputElement)
    await user.keyboard('9')
    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '1',
      '9',
      '3',
      '4',
    ])
    expect(onComplete).toHaveBeenCalledWith('1934')

    fireEvent.change(inputs[0] as HTMLInputElement, {
      target: { value: '12a3456' },
    })
    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '1',
      '2',
      '3',
      '4',
    ])
  })

  it('keeps draft gaps when a controlled parent echoes the new value', async () => {
    const user = userEvent.setup()
    render(<ControlledExample />)

    const inputs = screen.getAllByRole('textbox')
    await user.click(inputs[1] as HTMLInputElement)
    await user.keyboard('{Backspace}')
    expect(inputs.map((input) => (input as HTMLInputElement).value)).toEqual([
      '1',
      '',
      '3',
      '4',
    ])
  })

  it('connects description, error, disabled and autoFocus states', () => {
    const { rerender } = render(
      <Example
        autoFocus
        description="Revisa tu correo."
        error="Código incompleto."
      />,
    )

    const inputs = screen.getAllByRole('textbox')
    expect(inputs[0]).toHaveFocus()
    expect(inputs[0]).toHaveAttribute('aria-invalid', 'true')
    expect(inputs[0]).toHaveAccessibleDescription(
      'Revisa tu correo. Código incompleto.',
    )
    expect(screen.getByText('Código incompleto.')).toBeVisible()

    rerender(<Example disabled />)
    for (const input of inputs) {
      expect(input).toBeDisabled()
    }
  })
})
