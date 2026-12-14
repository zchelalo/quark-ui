// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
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
