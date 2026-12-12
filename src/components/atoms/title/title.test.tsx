// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Label } from '@/components/atoms/label'
import { Link } from '@/components/atoms/link'
import linkStyles from '@/components/atoms/link/link.module.css'
import { Title } from '@/components/atoms/title'

afterEach(cleanup)

describe('typography atoms', () => {
  it('keeps the heading level independent from its size', () => {
    render(
      <Title typographySize="large" variant="h3">
        Sección
      </Title>,
    )

    const title = screen.getByRole('heading', { level: 3, name: 'Sección' })
    expect(title).toHaveClass('fontSizeLg')
  })

  it('connects a label with its control', () => {
    render(<Label htmlFor="email">Correo</Label>)

    expect(screen.getByText('Correo')).toHaveAttribute('for', 'email')
  })

  it('renders a real anchor with underline control', () => {
    render(
      <Link href="/docs" underlined={false}>
        Documentación
      </Link>,
    )

    const link = screen.getByRole('link', { name: 'Documentación' })
    expect(link).toHaveAttribute('href', '/docs')
    expect(link).toHaveClass(linkStyles.root)
    expect(link).not.toHaveClass(linkStyles.isUnderlined)
  })
})
