import {
  createElement,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import styles from '@/components/molecules/empty-state/empty-state.module.css'
import { cx } from '@/lib/cx'

export type EmptyStateHeadingLevel = 'h2' | 'h3' | 'h4'

export interface EmptyStateProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  action?: ReactNode
  compact?: boolean
  description?: ReactNode
  headingLevel?: EmptyStateHeadingLevel
  icon?: ReactNode
  title: ReactNode
}

function DefaultIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      <path d="M4 7h16v10H4zM4 7l3-3h10l3 3M8 12h8" />
    </svg>
  )
}

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  function EmptyState(
    {
      action,
      className,
      compact = false,
      description,
      headingLevel = 'h3',
      icon,
      title,
      ...props
    },
    ref,
  ) {
    return (
      <div
        {...props}
        ref={ref}
        className={cx(styles.root, className)}
        data-compact={compact ? 'true' : undefined}
      >
        {icon === null ? null : (
          <span aria-hidden="true" className={styles.iconHost}>
            {icon ?? <DefaultIcon />}
          </span>
        )}
        {createElement(headingLevel, { className: styles.title }, title)}
        {description ? (
          <p className={styles.description}>{description}</p>
        ) : null}
        {action ? <div className={styles.action}>{action}</div> : null}
      </div>
    )
  },
)
