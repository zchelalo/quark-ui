// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Toast } from '@/components/molecules/toast'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function Example({
  duration = 5000,
  role,
  withAction = false,
}: {
  duration?: number
  role?: 'status' | 'alert'
  withAction?: boolean
}) {
  const [open, setOpen] = useState(true)
  return (
    <>
      <Toast
        action={
          withAction ? <button type="button">Deshacer</button> : undefined
        }
        description="Los cambios se guardaron."
        duration={duration}
        onOpenChange={setOpen}
        open={open}
        role={role}
        title="Cambios guardados"
      />
      <p>{open ? 'abierto' : 'cerrado'}</p>
    </>
  )
}

function ReopenableExample({ duration = 1000 }: { duration?: number }) {
  const [open, setOpen] = useState(true)
  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Reabrir
      </button>
      <Toast
        duration={duration}
        onOpenChange={setOpen}
        open={open}
        title="Cambios guardados"
      />
      <p>{open ? 'abierto' : 'cerrado'}</p>
    </>
  )
}

describe('Toast', () => {
  it('renders a status message with its action and close control', async () => {
    const user = userEvent.setup()
    render(<Example withAction />)

    const toast = screen.getByRole('status')
    expect(toast).toHaveTextContent('Cambios guardados')
    expect(toast).toHaveTextContent('Los cambios se guardaron.')
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeVisible()

    await user.click(
      screen.getByRole('button', { name: 'Cerrar notificación' }),
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('cerrado')).toBeVisible()
  })

  it('closes itself after the duration', () => {
    vi.useFakeTimers()
    render(<Example duration={1000} />)

    expect(screen.getByRole('status')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(999)
    })
    expect(screen.getByText('abierto')).toBeVisible()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('cerrado')).toBeVisible()
  })

  it('resets its remaining time when reopened after closing', () => {
    vi.useFakeTimers()
    render(<ReopenableExample duration={1000} />)

    act(() => {
      vi.advanceTimersByTime(400)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar notificación' }))
    expect(screen.getByText('cerrado')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Reabrir' }))
    expect(screen.getByText('abierto')).toBeVisible()
    act(() => {
      vi.advanceTimersByTime(999)
    })
    expect(screen.getByText('abierto')).toBeVisible()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.getByText('cerrado')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Reabrir' }))
    act(() => {
      vi.advanceTimersByTime(999)
    })
    expect(screen.getByText('abierto')).toBeVisible()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.getByText('cerrado')).toBeVisible()
  })

  it('pauses the timer while the pointer is inside', () => {
    vi.useFakeTimers()
    render(<Example duration={1000} />)

    const toast = screen.getByRole('status')
    fireEvent.pointerEnter(toast)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText('abierto')).toBeVisible()

    fireEvent.pointerLeave(toast)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('stays paused while focused after the pointer leaves and respects role', () => {
    vi.useFakeTimers()
    render(<Example duration={1000} role="alert" withAction />)

    const toast = screen.getByRole('alert')
    const action = screen.getByRole('button', { name: 'Deshacer' })
    fireEvent.focus(action)
    fireEvent.pointerEnter(toast)
    fireEvent.pointerLeave(toast)

    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText('abierto')).toBeVisible()

    fireEvent.blur(action, { relatedTarget: document.body })
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('stays open when the duration is zero', () => {
    vi.useFakeTimers()
    render(<Example duration={0} />)

    act(() => {
      vi.advanceTimersByTime(10000)
    })
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('exposes placement and defaults to bottom-end', () => {
    render(<Example />)

    expect(screen.getByRole('status')).toHaveAttribute(
      'data-placement',
      'bottom-end',
    )
  })

  it('renders a custom placement and variant', () => {
    render(
      <Toast
        description="Revisa los archivos modificados."
        onOpenChange={() => undefined}
        open
        placement="top-start"
        title="Aviso"
        variant="warning"
      />,
    )

    const toast = screen.getByRole('status')
    expect(toast).toHaveAttribute('data-placement', 'top-start')
    expect(toast).toHaveAttribute('data-variant', 'warning')
    expect(toast.querySelector('svg')).not.toBeNull()
  })
})
