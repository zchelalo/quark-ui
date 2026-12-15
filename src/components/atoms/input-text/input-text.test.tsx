// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { InputPassword } from '@/components/atoms/input-password'
import { InputText } from '@/components/atoms/input-text'

afterEach(cleanup)

describe('InputText', () => {
  it('keeps native attributes and points the ref at the input', () => {
    const ref = createRef<HTMLInputElement>()

    render(
      <InputText
        controlSize="lg"
        error
        name="displayName"
        ref={ref}
        required
        value="Ada"
        onChange={() => undefined}
      />,
    )

    const input = screen.getByRole('textbox')
    expect(input).toHaveAttribute('name', 'displayName')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toBeRequired()
    expect(ref.current).toBe(input)
  })

  it('toggles password visibility without losing the value', async () => {
    const user = userEvent.setup()
    const ref = createRef<HTMLInputElement>()

    render(
      <InputPassword
        defaultValue="secreto-largo"
        ref={ref}
        showPasswordLabel="Mostrar clave"
        hidePasswordLabel="Ocultar clave"
      />,
    )

    const input = ref.current
    expect(input).not.toBeNull()
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveValue('secreto-largo')

    await user.click(screen.getByRole('button', { name: 'Mostrar clave' }))

    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveValue('secreto-largo')
    expect(input).toHaveFocus()
    const hideButton = screen.getByRole('button', { name: 'Ocultar clave' })
    expect(hideButton).toBeInTheDocument()
    expect(hideButton).not.toHaveAttribute('aria-pressed')
  })

  it('does not derive an id from the field name', () => {
    render(
      <>
        <InputText name="shared" />
        <InputText name="shared" />
      </>,
    )

    for (const input of screen.getAllByRole('textbox')) {
      expect(input).not.toHaveAttribute('id')
    }
  })

  it('reserves space for both an end icon and the password action', () => {
    const { container } = render(
      <InputText
        iconEnd={<span>@</span>}
        isPasswordField
        showPasswordLabel="Mostrar clave"
      />,
    )

    const input = container.querySelector('input')
    expect(input).not.toBeNull()
    expect(input?.className).toContain('hasEndIconAndPassword')
    expect(screen.getByText('@')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Mostrar clave' }),
    ).toBeInTheDocument()
  })
})
