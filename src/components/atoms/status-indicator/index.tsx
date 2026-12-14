import { forwardRef, type HTMLAttributes } from 'react'
import styles from '@/components/atoms/status-indicator/status-indicator.module.css'
import { cx } from '@/lib/cx'

export type StatusIndicatorTone =
  'neutral' | 'info' | 'success' | 'warning' | 'danger'

export interface StatusIndicatorProps extends HTMLAttributes<HTMLSpanElement> {
  dotOnly?: boolean
  label: string
  tone?: StatusIndicatorTone
}

export const StatusIndicator = forwardRef<
  HTMLSpanElement,
  StatusIndicatorProps
>(function StatusIndicator(
  { className, dotOnly = false, label, tone = 'neutral', ...props },
  ref,
) {
  return (
    <span
      {...props}
      ref={ref}
      className={cx(styles.root, className)}
      data-dot-only={dotOnly ? 'true' : undefined}
      data-tone={tone}
    >
      <span aria-hidden="true" className={styles.dot} />
      <span className={dotOnly ? styles.labelHidden : styles.label}>
        {label}
      </span>
    </span>
  )
})
