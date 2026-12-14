import {
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useState,
} from 'react'
import styles from '@/components/molecules/alert/alert.module.css'
import { cx } from '@/lib/cx'

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger'

export interface AlertProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  actions?: ReactNode
  dismissLabel?: string
  dismissible?: boolean
  icon?: ReactNode
  onDismiss?: () => void
  title?: ReactNode
  variant?: AlertVariant
}

function DefaultIcon({ variant }: { variant: AlertVariant }) {
  const path =
    variant === 'success'
      ? 'm5 12 4 4L19 6'
      : variant === 'warning'
        ? 'M12 4 2.5 20h19L12 4Zm0 5v5m0 3v.1'
        : variant === 'danger'
          ? 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5v5m0 3v.1'
          : 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v.1M12 11v6'

  return (
    <svg
      aria-hidden="true"
      className={styles.icon}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d={path} />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  {
    actions,
    children,
    className,
    dismissLabel = 'Cerrar aviso',
    dismissible = false,
    icon,
    onDismiss,
    role = 'status',
    title,
    variant = 'info',
    ...props
  },
  ref,
) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) {
    return null
  }

  return (
    <div
      {...props}
      ref={ref}
      className={cx(styles.root, className)}
      data-variant={variant}
      role={role}
    >
      <span className={styles.iconHost}>
        {icon ?? <DefaultIcon variant={variant} />}
      </span>
      <div className={styles.content}>
        {title ? <p className={styles.title}>{title}</p> : null}
        <div className={styles.body}>{children}</div>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
      {dismissible ? (
        <button
          aria-label={dismissLabel}
          className={styles.dismiss}
          onClick={() => {
            setDismissed(true)
            onDismiss?.()
          }}
          type="button"
        >
          <CloseIcon />
        </button>
      ) : null}
    </div>
  )
})
