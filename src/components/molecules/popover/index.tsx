import {
  cloneElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import styles from '@/components/molecules/popover/popover.module.css'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { cx } from '@/lib/cx'
import { useOverlayLayer } from '@/lib/overlay-layer-context'

const focusableSelector =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'

export interface PopoverProps {
  children: ReactElement
  content: ReactNode
  defaultOpen?: boolean
  disabled?: boolean
  label?: string
  onOpenChange?: (open: boolean) => void
  open?: boolean
  placement?: 'above' | 'below'
  portalContainer?: HTMLElement | null
  className?: string
}

export function Popover({
  children,
  className,
  content,
  defaultOpen = false,
  disabled = false,
  label,
  onOpenChange,
  open: controlledOpen,
  placement = 'below',
  portalContainer,
}: PopoverProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const controlled = controlledOpen !== undefined
  const open = controlled ? controlledOpen : internalOpen
  const panelId = useId()
  const generatedTriggerId = useId()
  const triggerRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const overlayTarget = useOverlayLayer(portalContainer)
  const portalTarget =
    overlayTarget ?? (typeof document === 'undefined' ? null : document.body)

  const floating = useFloatingPanel({
    open,
    triggerRef,
    panelRef,
    position: placement,
    maxHeight: 320,
  })

  const setOpen = (next: boolean) => {
    if (next === open) {
      return
    }
    if (!controlled) {
      setInternalOpen(next)
    }
    onOpenChange?.(next)
  }

  useEffect(() => {
    if (!open || !floating.ready) {
      return
    }

    const panel = panelRef.current
    if (panel === null) {
      return
    }

    const first = panel.querySelector<HTMLElement>(focusableSelector)
    ;(first ?? panel).focus()
  }, [open, floating.ready])

  useEffect(() => {
    if (!open) {
      return
    }

    const close = (restoreFocus: boolean) => {
      if (!controlled) {
        setInternalOpen(false)
      }
      onOpenChange?.(false)
      if (restoreFocus) {
        triggerRef.current?.focus()
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) {
        return
      }
      if (panelRef.current?.contains(target)) {
        return
      }
      if (triggerRef.current?.contains(target)) {
        return
      }
      close(false)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [controlled, onOpenChange, open])

  const childProps = children.props as Record<string, unknown>
  const childRef = (children as unknown as { ref?: Ref<HTMLElement> }).ref
  const childId =
    typeof childProps.id === 'string' ? childProps.id : generatedTriggerId

  const setTriggerRef = (node: HTMLElement | null) => {
    triggerRef.current = node
    if (typeof childRef === 'function') {
      childRef(node)
    } else if (childRef) {
      ;(childRef as { current: HTMLElement | null }).current = node
    }
  }

  const originalClick = childProps.onClick
  const trigger = cloneElement(
    children as ReactElement<Record<string, unknown>>,
    {
      'aria-controls': open ? panelId : undefined,
      'aria-expanded': open,
      'aria-haspopup': 'dialog',
      id: childId,
      onClick: (event: unknown) => {
        if (typeof originalClick === 'function') {
          originalClick(event)
        }
        if (disabled) {
          return
        }
        const pointerEvent = event as { defaultPrevented?: boolean }
        if (!pointerEvent.defaultPrevented) {
          setOpen(!open)
        }
      },
      ref: setTriggerRef,
    },
  )

  return (
    <>
      {trigger}
      {open && portalTarget
        ? createPortal(
            <div
              aria-label={label}
              aria-labelledby={label ? undefined : childId}
              className={cx(styles.panel, className)}
              data-overlay-open="true"
              id={panelId}
              ref={panelRef}
              role="dialog"
              style={floating.styles}
              tabIndex={-1}
            >
              {content}
            </div>,
            portalTarget,
          )
        : null}
    </>
  )
}
