// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ActionMenu } from '@/components/molecules/action-menu'

afterEach(cleanup)

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver =
  ResizeObserverMock as unknown as typeof ResizeObserver

function Example({ onSelect = vi.fn() }: { onSelect?: () => void }) {
  return (
    <ActionMenu
      items={[
        { label: 'Editar', onSelect },
        { label: 'Duplicar', onSelect },
        { disabled: true, label: 'Archivar', onSelect },
        { danger: true, label: 'Eliminar', onSelect },
      ]}
      label="Acciones del proyecto"
    >
      <button type="button">Abrir acciones</button>
    </ActionMenu>
  )
}

describe('ActionMenu', () => {
  it('opens with the menu semantics and focuses the first action', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('button', { name: 'Abrir acciones' })
    await user.click(trigger)

    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('menu', { name: 'Acciones del proyecto' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Editar' })).toHaveFocus()
    expect(screen.getByRole('menuitem', { name: 'Archivar' })).toBeDisabled()
  })

  it('moves through enabled actions and skips disabled ones', async () => {
    const user = userEvent.setup()
    render(<Example />)

    await user.click(screen.getByRole('button', { name: 'Abrir acciones' }))
    const edit = screen.getByRole('menuitem', { name: 'Editar' })
    const duplicate = screen.getByRole('menuitem', { name: 'Duplicar' })
    const remove = screen.getByRole('menuitem', { name: 'Eliminar' })

    await user.keyboard('{ArrowDown}')
    expect(duplicate).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(remove).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(edit).toHaveFocus()
    await user.keyboard('{End}')
    expect(remove).toHaveFocus()
    await user.keyboard('{Home}')
    expect(edit).toHaveFocus()
  })

  it('selects an action, closes and restores focus to the trigger', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<Example onSelect={onSelect} />)

    const trigger = screen.getByRole('button', { name: 'Abrir acciones' })
    await user.click(trigger)
    await user.keyboard('{End}')
    await user.keyboard('{Enter}')

    expect(onSelect).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('closes with Escape and outside pointer', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const trigger = screen.getByRole('button', { name: 'Abrir acciones' })
    await user.click(trigger)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()

    await user.click(trigger)
    await user.click(document.body)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
