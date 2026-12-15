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
import styles from '@/components/molecules/tooltip/tooltip.module.css'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { useComposedRef } from '@/lib/compose-refs'
import { cx } from '@/lib/cx'
import { usePortalTarget } from '@/lib/use-portal-target'

export interface TooltipProps {
  content: ReactNode
  children: ReactElement
  placement?: 'above' | 'below'
  delay?: number
  disabled?: boolean
  portalContainer?: HTMLElement | null
  className?: string
}

export function Tooltip({
  content,
  children,
  placement = 'above',
  delay = 80,
  disabled = false,
  portalContainer,
  className,
}: TooltipProps) {
  const [open, setOpen] = useState(false)
  const tooltipId = useId()
  const triggerRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const openTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  )
  const portalTarget = usePortalTarget(portalContainer)

  const floating = useFloatingPanel({
    open,
    triggerRef,
    panelRef,
    position: placement,
    maxHeight: 320,
  })

  const clearTimers = () => {
    if (openTimer.current) clearTimeout(openTimer.current)
    if (closeTimer.current) clearTimeout(closeTimer.current)
  }

  const show = (immediate = false) => {
    if (disabled) return
    clearTimers()
    if (immediate) {
      setOpen(true)
      return
    }
    openTimer.current = setTimeout(() => setOpen(true), delay)
  }

  const hide = (immediate = false) => {
    clearTimers()
    if (immediate) {
      setOpen(false)
      return
    }
    closeTimer.current = setTimeout(() => setOpen(false), delay)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: clearTimers only reads refs.
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        clearTimers()
        setOpen(false)
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [open])

  // biome-ignore lint/correctness/useExhaustiveDependencies: timer refs are stable.
  useEffect(() => {
    return () => clearTimers()
  }, [])

  const childProps = children.props as Record<string, unknown> & {
    ref?: Ref<HTMLElement>
  }
  const triggerNodeRef = useComposedRef(triggerRef, childProps.ref)

  const mergeHandler = (name: string, handler: (event: unknown) => void) => {
    const original = childProps[name]
    return (event: unknown) => {
      if (typeof original === 'function') {
        original(event)
      }
      handler(event)
    }
  }

  const existingDescription = childProps['aria-describedby']
  const describedBy =
    [
      typeof existingDescription === 'string' ? existingDescription : '',
      open ? tooltipId : '',
    ]
      .filter(Boolean)
      .join(' ') || undefined

  const trigger = cloneElement(
    children as ReactElement<Record<string, unknown>>,
    {
      ...(disabled
        ? {}
        : {
            onPointerEnter: mergeHandler('onPointerEnter', () => show()),
            onPointerLeave: mergeHandler('onPointerLeave', () => hide()),
            onFocus: mergeHandler('onFocus', () => show(true)),
            onBlur: mergeHandler('onBlur', () => hide(true)),
          }),
      'aria-describedby': describedBy,
      ref: triggerNodeRef,
    },
  )

  return (
    <>
      {trigger}
      {open && content && portalTarget
        ? createPortal(
            <div
              className={cx(styles.panel, className)}
              data-overlay-open="true"
              id={tooltipId}
              onPointerEnter={clearTimers}
              onPointerLeave={() => hide()}
              ref={panelRef}
              role="tooltip"
              style={floating.styles}
            >
              {content}
            </div>,
            portalTarget,
          )
        : null}
    </>
  )
}
