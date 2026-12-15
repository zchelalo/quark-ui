// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Popover } from '@/components/molecules/popover'

afterEach(cleanup)

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver =
  ResizeObserverMock as unknown as typeof ResizeObserver

function Example() {
  return (
    <Popover content={<button type="button">Guardar</button>}>
      <button type="button">Abrir opciones</button>
    </Popover>
  )
}

function ControlledExample() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Popover
        content={<button type="button">Guardar</button>}
        onOpenChange={setOpen}
        open={open}
      >
        <button type="button">Abrir opciones</button>
      </Popover>
      <output>{open ? 'abierto' : 'cerrado'}</output>
    </>
  )
}

describe('Popover', () => {
  it('opens on click and focuses the first control', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('button', { name: 'Abrir opciones' })
    await user.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const dialog = screen.getByRole('dialog', { name: 'Abrir opciones' })
    expect(dialog).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar' })).toHaveFocus()
  })

  it('closes with Escape and restores focus to the trigger', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('button', { name: 'Abrir opciones' })
    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('closes on an outside pointer but not on a click inside', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('button', { name: 'Abrir opciones' })
    await user.click(trigger)

    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.click(document.body)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens with the keyboard and reports controlled changes', async () => {
    const user = userEvent.setup()
    render(<ControlledExample />)

    const trigger = screen.getByRole('button', { name: 'Abrir opciones' })
    trigger.focus()
    await user.keyboard('{Enter}')

    expect(screen.getByText('abierto')).toBeVisible()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{Escape}')
    expect(screen.getByText('cerrado')).toBeVisible()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes an open panel when disabled changes to true', async () => {
    const user = userEvent.setup()
    const content = <button type="button">Guardar</button>
    const { rerender } = render(
      <Popover content={content}>
        <button type="button">Abrir opciones</button>
      </Popover>,
    )

    await user.click(screen.getByRole('button', { name: 'Abrir opciones' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    rerender(
      <Popover content={content} disabled>
        <button type="button">Abrir opciones</button>
      </Popover>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    rerender(
      <Popover content={content}>
        <button type="button">Abrir opciones</button>
      </Popover>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('preserves a ref passed to the trigger element', async () => {
    const user = userEvent.setup()
    const triggerRef = createRef<HTMLButtonElement>()
    render(
      <Popover content={<button type="button">Guardar</button>}>
        <button ref={triggerRef} type="button">
          Abrir con ref
        </button>
      </Popover>,
    )

    const trigger = screen.getByRole('button', { name: 'Abrir con ref' })
    expect(triggerRef.current).toBe(trigger)

    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(triggerRef.current).toBe(trigger)
  })
})
