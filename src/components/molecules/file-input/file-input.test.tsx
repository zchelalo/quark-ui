// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FileInput } from '@/components/molecules/file-input'

afterEach(cleanup)

function makeFile(name: string, size = 2048, type = 'application/pdf') {
  return new File(['x'.repeat(size)], name, { type })
}

describe('FileInput', () => {
  it('shows label and connects description, accept and required', () => {
    render(
      <FileInput
        accept=".pdf,.png"
        description="Formatos permitidos: PDF y PNG."
        label="Documentos"
        required
      />,
    )

    const input = screen.getByLabelText(/Documentos/)
    expect(input).toHaveAttribute('type', 'file')
    expect(input).toHaveAttribute('accept', '.pdf,.png')
    expect(input).toBeRequired()
    expect(input).toHaveAccessibleDescription('Formatos permitidos: PDF y PNG.')
    expect(screen.getByText('Selecciona un archivo')).toBeVisible()
  })

  it('selects a file, displays it and removes it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<FileInput label="Documento" onChange={onChange} />)
    const input = screen.getByLabelText('Documento')
    const file = makeFile('contrato.pdf')

    await user.upload(input, file)

    expect(onChange).toHaveBeenCalledWith([file])
    expect(screen.getByText('contrato.pdf')).toBeVisible()
    expect(screen.getByText('2 KB')).toBeVisible()
    expect(screen.getByText('Cambiar archivo')).toBeVisible()

    await user.click(
      screen.getByRole('button', { name: 'Quitar contrato.pdf' }),
    )
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.queryByText('contrato.pdf')).not.toBeInTheDocument()
  })

  it('appends multiple files, deduplicates and removes individually', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<FileInput label="Adjuntos" multiple onChange={onChange} />)
    const input = screen.getByLabelText('Adjuntos')
    const first = makeFile('uno.pdf')
    const second = makeFile('dos.png', 1024, 'image/png')

    await user.upload(input, [first, second])
    expect(onChange).toHaveBeenLastCalledWith([first, second])
    expect(screen.getByText('uno.pdf')).toBeVisible()
    expect(screen.getByText('dos.png')).toBeVisible()

    await user.upload(input, first)
    expect(screen.getAllByText('uno.pdf')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Quitar uno.pdf' }))
    expect(onChange).toHaveBeenLastCalledWith([second])
    expect(screen.queryByText('uno.pdf')).not.toBeInTheDocument()
    expect(screen.getByText('dos.png')).toBeVisible()
  })

  it('supports controlled values, error and disabled states', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const existing = makeFile('existente.pdf')
    const { rerender } = render(
      <FileInput
        error="El archivo no es válido."
        label="Documento"
        onChange={onChange}
        value={[existing]}
      />,
    )

    const input = screen.getByLabelText('Documento')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('El archivo no es válido.')
    expect(screen.getByText('existente.pdf')).toBeVisible()

    await user.click(
      screen.getByRole('button', { name: 'Quitar existente.pdf' }),
    )
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.getByText('existente.pdf')).toBeVisible()

    rerender(<FileInput disabled label="Documento" value={[existing]} />)
    expect(input).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Quitar existente.pdf' }),
    ).toBeDisabled()
  })
})
