// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/molecules/accordion'

afterEach(cleanup)

function Example({ type = 'single' }: { type?: 'single' | 'multiple' }) {
  return (
    <Accordion defaultValue="one" type={type}>
      <AccordionItem value="one">
        <AccordionTrigger>Uno</AccordionTrigger>
        <AccordionContent>Contenido uno</AccordionContent>
      </AccordionItem>
      <AccordionItem value="two">
        <AccordionTrigger>Dos</AccordionTrigger>
        <AccordionContent>Contenido dos</AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

describe('Accordion', () => {
  it('connects trigger and content with ARIA state', async () => {
    const user = userEvent.setup()
    render(<Example />)

    const one = screen.getByRole('button', { name: 'Uno' })
    const two = screen.getByRole('button', { name: 'Dos' })
    expect(one).toHaveAttribute('aria-expanded', 'true')
    expect(two).toHaveAttribute('aria-expanded', 'false')

    const contentId = two.getAttribute('aria-controls')
    expect(contentId).toBeTruthy()
    expect(document.getElementById(contentId ?? '')).toHaveAttribute(
      'data-state',
      'closed',
    )

    await user.click(two)
    expect(two).toHaveAttribute('aria-expanded', 'true')
    expect(one).toHaveAttribute('aria-expanded', 'false')
  })

  it('supports multiple open items', async () => {
    const user = userEvent.setup()
    render(<Example type="multiple" />)

    const one = screen.getByRole('button', { name: 'Uno' })
    const two = screen.getByRole('button', { name: 'Dos' })

    await user.click(two)
    expect(one).toHaveAttribute('aria-expanded', 'true')
    expect(two).toHaveAttribute('aria-expanded', 'true')
  })
})
