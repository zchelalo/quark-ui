// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { InputPassword } from '@/components/atoms/input-password'
import { InputText } from '@/components/atoms/input-text'
import { Field } from '@/components/molecules/field'

afterEach(cleanup)

describe('Field', () => {
  it('connects label, description, error and control', () => {
    render(
      <Field
        description="Ayuda contextual"
        error="Este campo es obligatorio"
        id="display-name"
        label="Nombre"
        required
      >
        <InputText name="displayName" />
      </Field>,
    )

    const input = screen.getByRole('textbox', { name: /Nombre/ })
    expect(input).toHaveAttribute('id', 'display-name')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-required', 'true')
    expect(input).toHaveAttribute(
      'aria-describedby',
      'display-name-description display-name-error',
    )
    expect(screen.getByText('Ayuda contextual')).toHaveAttribute(
      'id',
      'display-name-description',
    )
    const error = screen.getByText('Este campo es obligatorio')
    expect(error).toHaveAttribute('id', 'display-name-error')
    expect(error).toHaveAttribute('role', 'alert')
  })

  it('preserves consumer-described relations and the control id', () => {
    render(
      <Field id="password" label="Contraseña">
        <InputPassword aria-describedby="external-hint" id="password-control" />
      </Field>,
    )

    const input = screen.getByLabelText('Contraseña')
    expect(input).toHaveAttribute('id', 'password-control')
    expect(input).toHaveAttribute('aria-describedby', 'external-hint')
  })
})
