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
import { DialogCloseIcon } from '@/components/molecules/dialog/dialog-close-icon'
import { focusInitialFocusTarget } from '@/components/molecules/dialog/dialog-focus'
import { cx } from '@/lib/cx'
import {
  findModalDialog,
  getTabbableElements,
  wrapTabbableFocus,
} from '@/lib/focus-navigation'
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
  const headingRef = useRef<HTMLDivElement>(null)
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

    return () => {
      if (dialog.open) {
        dialog.close()
      }
      document.body.style.overflow = bodyOverflow
      previous?.focus()
    }
  }, [present])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!present || phase !== 'open' || !dialog) {
      return
    }

    const frame = requestAnimationFrame(() => {
      focusInitialFocusTarget(dialog, initialFocusRef, headingRef.current)
    })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || event.defaultPrevented) {
        return
      }
      const active = document.activeElement
      if (!(active instanceof HTMLElement)) {
        return
      }
      if (findModalDialog(active) !== dialog) {
        return
      }

      const focusables = getTabbableElements(dialog)
      if (focusables.length === 0) {
        event.preventDefault()
        headingRef.current?.focus()
        return
      }
      if (wrapTabbableFocus(focusables, event.shiftKey)) {
        event.preventDefault()
      }
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [present, phase, initialFocusRef])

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
      inert={phase === 'closed' ? true : undefined}
      onCancel={(event) => {
        event.preventDefault()
        if (phase === 'open' && dismissibleRef.current && !hasOpenLayer()) {
          onCloseRef.current()
        }
      }}
      onPointerDown={(event) => {
        if (
          phase === 'open' &&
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
            <div className={styles.heading} ref={headingRef} tabIndex={-1}>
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
                data-dialog-close=""
                onClick={() => {
                  if (phase === 'open') {
                    onCloseRef.current()
                  }
                }}
                type="button"
              >
                <DialogCloseIcon />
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
