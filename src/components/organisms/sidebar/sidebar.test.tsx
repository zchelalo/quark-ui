// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Sidebar } from '@/components/organisms/sidebar'

const originalMatchMedia = window.matchMedia

function stubMatchMedia(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      addEventListener: vi.fn(),
      addListener: vi.fn(),
      dispatchEvent: vi.fn(),
      matches,
      media: query,
      onchange: null,
      removeEventListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
}

afterEach(() => {
  cleanup()
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: originalMatchMedia,
  })
})

const navigation = (
  <>
    <a href="#resumen">Resumen</a>
    <a href="#personas">Personas</a>
  </>
)

describe('Sidebar', () => {
  it('keeps one accessible navigation tree and toggles it with the menu button', async () => {
    const user = userEvent.setup()
    render(
      <Sidebar navigation={navigation} navigationLabel="Secciones del panel" />,
    )

    expect(
      screen.getByRole('navigation', { name: 'Secciones del panel' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('link')).toHaveLength(2)
    const toggle = screen.getByRole('button', { name: 'Menú' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveAttribute('aria-controls')

    await user.click(toggle)
    const close = screen.getByRole('button', { name: 'Cerrar' })
    expect(close).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('supports controlled open state and calls onOpenChange', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <Sidebar
        navigation={navigation}
        onOpenChange={onOpenChange}
        open={false}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Menú' }))
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    expect(screen.getByRole('button', { name: 'Menú' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )

    rerender(
      <Sidebar navigation={navigation} onOpenChange={onOpenChange} open />,
    )
    await user.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it('closes with Escape on narrow viewports and returns focus to the toggle', async () => {
    stubMatchMedia(true)
    const user = userEvent.setup()
    render(<Sidebar defaultOpen navigation={navigation} />)

    const link = screen.getByRole('link', { name: 'Resumen' })
    link.focus()
    await user.keyboard('{Escape}')

    const toggle = screen.getByRole('button', { name: 'Menú' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
  })

  it('ignores Escape on wide viewports', async () => {
    stubMatchMedia(false)
    const user = userEvent.setup()
    render(<Sidebar defaultOpen navigation={navigation} />)

    screen.getByRole('link', { name: 'Resumen' }).focus()
    await user.keyboard('{Escape}')

    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })
})
