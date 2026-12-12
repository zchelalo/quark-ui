import {
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Text } from '@/components/atoms/text'
import { Title } from '@/components/atoms/title'
import styles from '@/components/molecules/dialog/dialog.module.css'
import { cx } from '@/lib/cx'
import { OverlayLayerContext } from '@/lib/overlay-layer-context'

export interface DialogProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  dismissible?: boolean
  closeLabel?: string
  className?: string
  initialFocusRef?: RefObject<HTMLElement | null>
}

const focusableSelector =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'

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

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  dismissible = true,
  closeLabel = 'Cerrar',
  className,
  initialFocusRef,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const [present, setPresent] = useState(open)
  const [phase, setPhase] = useState<'open' | 'closed'>(
    open ? 'open' : 'closed',
  )
  const [layerHost, setLayerHost] = useState<HTMLDivElement | null>(null)
  const onCloseRef = useRef(onClose)
  const dismissibleRef = useRef(dismissible)
  const exitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (open) {
      if (exitTimer.current) {
        clearTimeout(exitTimer.current)
      }
      setPresent(true)
      setPhase('open')
      return
    }

    if (!present) {
      return
    }

    setPhase('closed')
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    if (reducedMotion) {
      setPresent(false)
      return
    }

    // animationend is the primary signal; this fallback covers interrupted
    // animations without restoring the document scroll early.
    exitTimer.current = setTimeout(() => setPresent(false), 400)

    return () => {
      if (exitTimer.current) {
        clearTimeout(exitTimer.current)
      }
    }
  }, [open, present])

  useEffect(() => {
    return () => {
      if (exitTimer.current) {
        clearTimeout(exitTimer.current)
      }
    }
  }, [])

  useEffect(() => {
    onCloseRef.current = onClose
    dismissibleRef.current = dismissible
  }, [dismissible, onClose])

  const hasOpenLayer = () =>
    dialogRef.current?.querySelector('[data-overlay-open="true"]') !== null

  useEffect(() => {
    const dialog = dialogRef.current
    if (!present || !dialog) {
      return
    }

    const previous = document.activeElement as HTMLElement | null
    const bodyOverflow = document.body.style.overflow

    // Lock the document before showing the modal so no intermediate frame
    // paints the page scrollbar.
    document.body.style.overflow = 'hidden'

    if (!dialog.open) {
      dialog.showModal()
    }

    const frame = requestAnimationFrame(() => {
      const target =
        initialFocusRef?.current ??
        dialog.querySelector<HTMLElement>(
          `[data-dialog-initial-focus], ${focusableSelector}`,
        ) ??
        dialog
      target.focus()
    })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') {
        return
      }

      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter(
        (element) =>
          element.offsetParent !== null || element === document.activeElement,
      )

      if (focusables.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown)
      if (dialog.open) {
        dialog.close()
      }
      document.body.style.overflow = bodyOverflow
      previous?.focus()
    }
  }, [present, initialFocusRef])

  if (!present) {
    return null
  }

  return (
    <dialog
      aria-describedby={description ? descriptionId : undefined}
      aria-labelledby={titleId}
      aria-modal="true"
      className={styles.dialog}
      data-state={phase}
      onCancel={(event) => {
        event.preventDefault()
        if (dismissibleRef.current && !hasOpenLayer()) {
          onCloseRef.current()
        }
      }}
      onPointerDown={(event) => {
        if (
          event.target === event.currentTarget &&
          dismissibleRef.current &&
          !hasOpenLayer()
        ) {
          onCloseRef.current()
        }
      }}
      ref={dialogRef}
    >
      <OverlayLayerContext.Provider value={layerHost}>
        <div
          className={cx(styles.panel, className)}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && phase === 'closed') {
              if (exitTimer.current) {
                clearTimeout(exitTimer.current)
              }
              setPresent(false)
            }
          }}
        >
          <header className={styles.header}>
            <div className={styles.heading}>
              <Title id={titleId} typographySize="large" variant="h2">
                {title}
              </Title>
              {description ? (
                <Text
                  className={styles.description}
                  id={descriptionId}
                  typographySize="small"
                >
                  {description}
                </Text>
              ) : null}
            </div>
            {dismissible ? (
              <button
                aria-label={closeLabel}
                className={styles.close}
                data-dialog-initial-focus=""
                onClick={() => onCloseRef.current()}
                type="button"
              >
                <CloseIcon />
              </button>
            ) : null}
          </header>

          <div className={styles.content}>{children}</div>

          {footer ? <footer className={styles.footer}>{footer}</footer> : null}
        </div>
        <div className={styles.layerHost} ref={setLayerHost} />
      </OverlayLayerContext.Provider>
    </dialog>
  )
}
