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
import { useOverlayLayer } from '@/lib/overlay-layer-context'

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger'

export interface ToastProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  action?: ReactNode
  closeLabel?: string
  description?: ReactNode
  duration?: number
  onOpenChange: (open: boolean) => void
  open: boolean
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

export const Toast = forwardRef<HTMLDivElement, ToastProps>(function Toast(
  {
    action,
    className,
    closeLabel = 'Cerrar notificación',
    description,
    duration = 5000,
    onOpenChange,
    open,
    portalContainer,
    title,
    variant = 'info',
    ...props
  },
  ref,
) {
  const [paused, setPaused] = useState(false)
  const remaining = useRef(duration)
  const overlayTarget = useOverlayLayer(portalContainer)
  const portalTarget =
    overlayTarget ?? (typeof document === 'undefined' ? null : document.body)

  useEffect(() => {
    remaining.current = duration
    if (open) {
      setPaused(false)
    }
  }, [duration, open])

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
      data-variant={variant}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false)
        }
      }}
      onFocusCapture={() => setPaused(true)}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      role="status"
    >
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
