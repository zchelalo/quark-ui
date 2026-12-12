import { forwardRef, type HTMLAttributes } from 'react'
import styles from '@/components/atoms/spinner/spinner.module.css'
import { cx } from '@/lib/cx'

export type SpinnerSize = 'sm' | 'md' | 'lg'

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: SpinnerSize
  label?: string
}

const sizeClasses: Record<SpinnerSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(
  function Spinner(
    { size = 'md', label = 'Cargando', className, ...props },
    ref,
  ) {
    return (
      <span
        {...props}
        ref={ref}
        role="status"
        aria-label={label}
        className={cx(styles.root, sizeClasses[size], className)}
      >
        <span aria-hidden="true" className={styles.indicator} />
      </span>
    )
  },
)
