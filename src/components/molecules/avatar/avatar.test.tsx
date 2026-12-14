// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Avatar } from '@/components/molecules/avatar'

afterEach(cleanup)

describe('Avatar', () => {
  it('renders initials when there is no image', () => {
    render(<Avatar name="Ada Lovelace" />)

    const fallback = screen.getByRole('img', { name: 'Ada Lovelace' })
    expect(fallback).toHaveTextContent('AL')
  })

  it('renders the image with an accessible alternative', () => {
    render(<Avatar alt="Retrato de Ada" name="Ada Lovelace" src="/ada.jpg" />)

    expect(screen.getByRole('img', { name: 'Retrato de Ada' })).toHaveAttribute(
      'src',
      '/ada.jpg',
    )
  })

  it('falls back when the image fails', () => {
    render(<Avatar name="Grace Hopper" src="/missing.jpg" />)

    fireEvent.error(screen.getByRole('img', { name: 'Grace Hopper' }))

    const fallback = screen.getByRole('img', { name: 'Grace Hopper' })
    expect(fallback).toHaveTextContent('GH')
    expect(fallback.tagName).toBe('SPAN')
  })

  it('accepts custom fallback, size and shape', () => {
    render(
      <Avatar
        fallback={<span>★</span>}
        name="Equipo"
        shape="square"
        size="lg"
      />,
    )

    const avatar = screen.getByRole('img', { name: 'Equipo' }).parentElement
    expect(avatar).toHaveAttribute('data-size', 'lg')
    expect(avatar).toHaveAttribute('data-shape', 'square')
    expect(screen.getByText('★')).toBeVisible()
  })
})
