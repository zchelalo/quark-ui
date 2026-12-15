// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/molecules/tabs'

afterEach(cleanup)

function Example({
  activationMode = 'automatic',
  orientation = 'horizontal',
}: {
  activationMode?: 'automatic' | 'manual'
  orientation?: 'horizontal' | 'vertical'
} = {}) {
  return (
    <Tabs
      activationMode={activationMode}
      defaultValue="preview"
      orientation={orientation}
    >
      <TabsList aria-label="Vista">
        <TabsTrigger value="preview">Vista previa</TabsTrigger>
        <TabsTrigger value="code">Código</TabsTrigger>
        <TabsTrigger disabled value="notes">
          Notas
        </TabsTrigger>
      </TabsList>
      <TabsContent value="preview">Contenido previo</TabsContent>
      <TabsContent value="code">Contenido de código</TabsContent>
      <TabsContent value="notes">Contenido de notas</TabsContent>
    </Tabs>
  )
}

function ControlledExample() {
  const [value, setValue] = useState('preview')
  return (
    <>
      <Tabs onValueChange={setValue} value={value}>
        <TabsList aria-label="Vista controlada">
          <TabsTrigger value="preview">Vista previa</TabsTrigger>
          <TabsTrigger value="code">Código</TabsTrigger>
        </TabsList>
        <TabsContent value="preview">Contenido previo</TabsContent>
        <TabsContent value="code">Contenido de código</TabsContent>
      </Tabs>
      <output>{value}</output>
    </>
  )
}

function MutableTrigger({
  children,
  control,
  value,
}: {
  children: string
  control: { setDisabled?: (value: boolean) => void }
  value: string
}) {
  const [disabled, setDisabled] = useState(false)
  control.setDisabled = setDisabled
  return (
    <TabsTrigger disabled={disabled} value={value}>
      {children}
    </TabsTrigger>
  )
}

function RemovableTrigger({
  children,
  control,
  value,
}: {
  children: string
  control: { hide?: () => void }
  value: string
}) {
  const [visible, setVisible] = useState(true)
  control.hide = () => setVisible(false)
  return visible ? <TabsTrigger value={value}>{children}</TabsTrigger> : null
}

describe('Tabs', () => {
  it('connects tabs and panels with ARIA state', () => {
    render(<Example />)

    const preview = screen.getByRole('tab', { name: 'Vista previa' })
    const code = screen.getByRole('tab', { name: 'Código' })
    const notes = screen.getByRole('tab', { name: 'Notas' })

    expect(preview).toHaveAttribute('aria-selected', 'true')
    expect(preview).toHaveAttribute('tabindex', '0')
    expect(code).toHaveAttribute('aria-selected', 'false')
    expect(code).toHaveAttribute('tabindex', '-1')
    expect(notes).toBeDisabled()

    const previewPanel = document.getElementById(
      preview.getAttribute('aria-controls') ?? '',
    )
    expect(previewPanel).toBeVisible()
    expect(previewPanel).toHaveAttribute('role', 'tabpanel')
    expect(previewPanel).toHaveAttribute(
      'aria-labelledby',
      preview.getAttribute('id'),
    )

    const codePanel = document.getElementById(
      code.getAttribute('aria-controls') ?? '',
    )
    expect(codePanel).not.toBeVisible()
    expect(codePanel).toHaveAttribute('hidden')
  })

  it('changes the active panel when a tab is clicked', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const code = screen.getByRole('tab', { name: 'Código' })
    await user.click(code)

    expect(code).toHaveAttribute('aria-selected', 'true')
    expect(code).toHaveAttribute('tabindex', '0')
    expect(screen.getByText('Contenido de código')).toBeVisible()
    expect(screen.getByText('Contenido previo')).not.toBeVisible()
  })

  it('moves focus and activates tabs with horizontal arrow keys', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const preview = screen.getByRole('tab', { name: 'Vista previa' })
    const code = screen.getByRole('tab', { name: 'Código' })

    preview.focus()
    await user.keyboard('{ArrowRight}')

    expect(code).toHaveFocus()
    expect(code).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Contenido de código')).toBeVisible()

    await user.keyboard('{ArrowRight}')
    expect(preview).toHaveFocus()
    expect(preview).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{End}')
    expect(code).toHaveFocus()
    await user.keyboard('{Home}')
    expect(preview).toHaveFocus()
  })

  it('separates focus from selection in manual mode', async () => {
    const user = userEvent.setup()
    render(<Example activationMode="manual" />)

    const preview = screen.getByRole('tab', { name: 'Vista previa' })
    const code = screen.getByRole('tab', { name: 'Código' })

    preview.focus()
    await user.keyboard('{ArrowRight}')

    expect(code).toHaveFocus()
    expect(code).toHaveAttribute('aria-selected', 'false')
    expect(preview).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{Enter}')
    expect(code).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Contenido de código')).toBeVisible()
  })

  it('uses vertical arrow keys for a vertical list', async () => {
    const user = userEvent.setup()
    render(<Example orientation="vertical" />)

    const preview = screen.getByRole('tab', { name: 'Vista previa' })
    const code = screen.getByRole('tab', { name: 'Código' })

    preview.focus()
    await user.keyboard('{ArrowDown}')
    expect(code).toHaveFocus()

    await user.keyboard('{ArrowUp}')
    expect(preview).toHaveFocus()
  })

  it('reports controlled changes and keeps panels mounted', async () => {
    const user = userEvent.setup()
    render(<ControlledExample />)

    const code = screen.getByRole('tab', { name: 'Código' })
    await user.click(code)

    expect(screen.getByText('code')).toBeVisible()
    expect(screen.getByText('Contenido de código')).toBeVisible()
    expect(screen.getByText('Contenido previo')).not.toBeVisible()
  })

  it('keeps one tab stop when opened without a default value', () => {
    render(
      <Tabs>
        <TabsList aria-label="Sin selección">
          <TabsTrigger disabled value="one">
            Uno
          </TabsTrigger>
          <TabsTrigger value="two">Dos</TabsTrigger>
          <TabsTrigger value="three">Tres</TabsTrigger>
        </TabsList>
      </Tabs>,
    )

    expect(screen.getByRole('tab', { name: 'Uno' })).toHaveAttribute(
      'tabindex',
      '-1',
    )
    expect(screen.getByRole('tab', { name: 'Dos' })).toHaveAttribute(
      'tabindex',
      '0',
    )
    expect(screen.getByRole('tab', { name: 'Tres' })).toHaveAttribute(
      'tabindex',
      '-1',
    )
  })

  it('does not create a tab stop when all tabs are disabled', () => {
    render(
      <Tabs>
        <TabsList aria-label="Todo deshabilitado">
          <TabsTrigger disabled value="one">
            Uno
          </TabsTrigger>
          <TabsTrigger disabled value="two">
            Dos
          </TabsTrigger>
        </TabsList>
      </Tabs>,
    )

    for (const tab of screen.getAllByRole('tab')) {
      expect(tab).toHaveAttribute('tabindex', '-1')
    }
  })

  it('recalculates the tab stop when a child disables the active trigger', async () => {
    const control: { setDisabled?: (value: boolean) => void } = {}
    const onValueChange = vi.fn()
    render(
      <Tabs defaultValue="preview" onValueChange={onValueChange}>
        <TabsList aria-label="Vista dinámica">
          <MutableTrigger control={control} value="preview">
            Vista previa
          </MutableTrigger>
          <TabsTrigger value="code">Código</TabsTrigger>
        </TabsList>
      </Tabs>,
    )

    const preview = screen.getByRole('tab', { name: 'Vista previa' })
    const code = screen.getByRole('tab', { name: 'Código' })
    expect(preview).toHaveAttribute('tabindex', '0')
    expect(code).toHaveAttribute('tabindex', '-1')

    act(() => control.setDisabled?.(true))

    await waitFor(() => expect(code).toHaveAttribute('tabindex', '0'))
    expect(preview).toHaveAttribute('tabindex', '-1')
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('recalculates the tab stop when a child removes the active trigger', async () => {
    const control: { hide?: () => void } = {}
    render(
      <Tabs defaultValue="preview">
        <TabsList aria-label="Vista removible">
          <RemovableTrigger control={control} value="preview">
            Vista previa
          </RemovableTrigger>
          <TabsTrigger value="code">Código</TabsTrigger>
        </TabsList>
      </Tabs>,
    )

    const code = screen.getByRole('tab', { name: 'Código' })
    expect(code).toHaveAttribute('tabindex', '-1')

    act(() => control.hide?.())

    await waitFor(() =>
      expect(screen.queryByRole('tab', { name: 'Vista previa' })).toBeNull(),
    )
    await waitFor(() => expect(code).toHaveAttribute('tabindex', '0'))
  })

  it('recalculates the tab stop when an ancestor fieldset is disabled', async () => {
    render(
      <fieldset>
        <Tabs defaultValue="preview">
          <TabsList aria-label="Vista en fieldset">
            <TabsTrigger value="preview">Vista previa</TabsTrigger>
            <TabsTrigger value="code">Código</TabsTrigger>
          </TabsList>
        </Tabs>
      </fieldset>,
    )

    const fieldset = document.querySelector('fieldset') as HTMLFieldSetElement
    const preview = screen.getByRole('tab', { name: 'Vista previa' })
    const code = screen.getByRole('tab', { name: 'Código' })
    expect(preview).toHaveAttribute('tabindex', '0')
    expect(code).toHaveAttribute('tabindex', '-1')

    act(() => {
      fieldset.disabled = true
    })
    await waitFor(() => expect(preview).toHaveAttribute('tabindex', '-1'))
    expect(code).toHaveAttribute('tabindex', '-1')

    act(() => {
      fieldset.disabled = false
    })
    await waitFor(() => expect(preview).toHaveAttribute('tabindex', '0'))
    expect(code).toHaveAttribute('tabindex', '-1')
  })

  it('skips tabs disabled by a fieldset during keyboard navigation', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <Tabs defaultValue="two" onValueChange={onValueChange}>
        <TabsList aria-label="Vista con fieldset parcial">
          <fieldset disabled>
            <TabsTrigger value="one">Uno</TabsTrigger>
          </fieldset>
          <TabsTrigger value="two">Dos</TabsTrigger>
          <TabsTrigger value="three">Tres</TabsTrigger>
        </TabsList>
        <TabsContent value="one">Panel uno</TabsContent>
        <TabsContent value="two">Panel dos</TabsContent>
        <TabsContent value="three">Panel tres</TabsContent>
      </Tabs>,
    )

    const one = screen.getByRole('tab', { name: 'Uno' })
    const two = screen.getByRole('tab', { name: 'Dos' })
    const three = screen.getByRole('tab', { name: 'Tres' })
    expect(one).toHaveAttribute('tabindex', '-1')
    expect(two).toHaveAttribute('tabindex', '0')

    two.focus()
    await user.keyboard('{Home}')
    expect(two).toHaveFocus()
    expect(two).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{End}')
    expect(three).toHaveFocus()
    expect(three).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{ArrowLeft}')
    expect(two).toHaveFocus()
    expect(two).toHaveAttribute('aria-selected', 'true')
    expect(one).toHaveAttribute('aria-selected', 'false')
    expect(onValueChange.mock.calls).toEqual([['three'], ['two']])
  })

  it('keeps IDs unique across instances', () => {
    render(
      <>
        <Example />
        <Example />
      </>,
    )

    const previews = screen.getAllByRole('tab', { name: 'Vista previa' })
    const ids = previews.map((tab) => tab.getAttribute('aria-controls') ?? '')
    expect(new Set(ids).size).toBe(ids.length)
  })
})
