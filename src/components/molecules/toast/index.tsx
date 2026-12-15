import {
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import styles from '@/components/molecules/toast/toast.module.css'
import { cx } from '@/lib/cx'
import { usePortalTarget } from '@/lib/use-portal-target'

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger'
export type ToastPlacement =
  'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'

export interface ToastProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  action?: ReactNode
  closeLabel?: string
  description?: ReactNode
  duration?: number
  onOpenChange: (open: boolean) => void
  open: boolean
  placement?: ToastPlacement
  portalContainer?: HTMLElement | null
  title?: ReactNode
  variant?: ToastVariant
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

function VariantIcon({ variant }: { variant: ToastVariant }) {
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

export const Toast = forwardRef<HTMLDivElement, ToastProps>(function Toast(
  {
    action,
    className,
    closeLabel = 'Cerrar notificación',
    description,
    duration = 5000,
    onBlurCapture,
    onFocusCapture,
    onOpenChange,
    onPointerEnter,
    onPointerLeave,
    open,
    placement = 'bottom-end',
    portalContainer,
    role = 'status',
    title,
    variant = 'info',
    ...props
  },
  ref,
) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const paused = hovered || focused
  const remaining = useRef(duration)
  const durationRef = useRef(duration)
  const portalTarget = usePortalTarget(portalContainer)

  useEffect(() => {
    durationRef.current = duration
    remaining.current = duration
  }, [duration])

  useEffect(() => {
    if (open) {
      remaining.current = durationRef.current
      setHovered(false)
      setFocused(false)
    }
  }, [open])

  useEffect(() => {
    if (!open || duration <= 0 || paused) {
      return
    }

    const startedAt = Date.now()
    const timer = setTimeout(() => {
      onOpenChange(false)
    }, remaining.current)

    return () => {
      clearTimeout(timer)
      remaining.current = Math.max(
        0,
        remaining.current - (Date.now() - startedAt),
      )
    }
  }, [duration, onOpenChange, open, paused])

  if (!open || portalTarget === null) {
    return null
  }

  return createPortal(
    <div
      {...props}
      ref={ref}
      aria-atomic="true"
      className={cx(styles.root, className)}
      data-placement={placement}
      data-variant={variant}
      onBlurCapture={(event) => {
        onBlurCapture?.(event)
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false)
        }
      }}
      onFocusCapture={(event) => {
        onFocusCapture?.(event)
        setFocused(true)
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event)
        setHovered(true)
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        setHovered(false)
      }}
      role={role}
    >
      <span aria-hidden="true" className={styles.iconHost}>
        <VariantIcon variant={variant} />
      </span>
      <div className={styles.content}>
        {title ? <p className={styles.title}>{title}</p> : null}
        {description ? (
          <p className={styles.description}>{description}</p>
        ) : null}
        {action ? <div className={styles.action}>{action}</div> : null}
      </div>
      <button
        aria-label={closeLabel}
        className={styles.close}
        onClick={() => onOpenChange(false)}
        type="button"
      >
        <CloseIcon />
      </button>
    </div>,
    portalTarget,
  )
})
