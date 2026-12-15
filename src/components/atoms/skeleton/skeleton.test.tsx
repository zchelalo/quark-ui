// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Skeleton } from '@/components/atoms/skeleton'
import styles from '@/components/atoms/skeleton/skeleton.module.css'

afterEach(cleanup)

describe('Skeleton', () => {
  it('is hidden from assistive technology and defaults to text', () => {
    const ref = createRef<HTMLDivElement>()
    const { container } = render(<Skeleton ref={ref} />)

    const skeleton = container.firstElementChild
    expect(skeleton).toHaveClass(styles.root, styles.variantText)
    expect(skeleton).toHaveAttribute('aria-hidden', 'true')
    expect(ref.current).toBe(skeleton)
  })

  it('maps circle and block variants and forwards attributes', () => {
    const { container } = render(
      <Skeleton className="custom-skeleton" variant="circle" />,
    )

    const skeleton = container.firstElementChild
    expect(skeleton).toHaveClass(styles.variantCircle, 'custom-skeleton')
    expect(skeleton).not.toHaveClass(styles.variantBlock)
  })
})
