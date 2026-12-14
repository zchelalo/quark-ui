import {
  cloneElement,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import styles from '@/components/molecules/action-menu/action-menu.module.css'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { cx } from '@/lib/cx'
import { useOverlayLayer } from '@/lib/overlay-layer-context'

export interface ActionMenuItem {
  danger?: boolean
  description?: ReactNode
  disabled?: boolean
  icon?: ReactNode
  label: string
  onSelect: () => void
}

export interface ActionMenuProps {
  children: ReactElement
  className?: string
  defaultOpen?: boolean
  items: ActionMenuItem[]
  label: string
  onOpenChange?: (open: boolean) => void
  open?: boolean
  placement?: 'above' | 'below'
  portalContainer?: HTMLElement | null
}

export function ActionMenu({
  children,
  className,
  defaultOpen = false,
  items,
  label,
  onOpenChange,
  open: controlledOpen,
  placement = 'below',
  portalContainer,
}: ActionMenuProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const controlled = controlledOpen !== undefined
  const open = controlled ? controlledOpen : internalOpen
  const panelId = useId()
  const triggerId = useId()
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

    const first = panelRef.current?.querySelector<HTMLButtonElement>(
      '[role="menuitem"]:not(:disabled)',
    )
    first?.focus()
  }, [floating.ready, open])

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

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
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

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') {
      setOpen(false)
      triggerRef.current?.focus()
      return
    }

    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End']
    if (!keys.includes(event.key)) {
      return
    }

    const menuItems = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)',
      ),
    )
    if (menuItems.length === 0) {
      return
    }

    event.preventDefault()
    const current = menuItems.indexOf(
      document.activeElement as HTMLButtonElement,
    )
    let next: number

    if (event.key === 'Home') {
      next = 0
    } else if (event.key === 'End') {
      next = menuItems.length - 1
    } else {
      const direction = event.key === 'ArrowDown' ? 1 : -1
      const origin = current === -1 ? 0 : current
      next = (origin + direction + menuItems.length) % menuItems.length
    }

    menuItems[next]?.focus()
  }

  const childProps = children.props as Record<string, unknown>
  const childRef = (children as unknown as { ref?: Ref<HTMLElement> }).ref
  const existingId =
    typeof childProps.id === 'string' ? childProps.id : triggerId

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
      'aria-haspopup': 'menu',
      id: existingId,
      onClick: (event: unknown) => {
        if (typeof originalClick === 'function') {
          originalClick(event)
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
              className={cx(styles.panel, className)}
              data-overlay-open="true"
              id={panelId}
              onKeyDown={onMenuKeyDown}
              ref={panelRef}
              role="menu"
              style={floating.styles}
            >
              {items.map((item) => (
                <button
                  aria-disabled={item.disabled ? true : undefined}
                  className={cx(styles.item, item.danger && styles.isDanger)}
                  disabled={item.disabled}
                  key={item.label}
                  onClick={() => {
                    item.onSelect()
                    setOpen(false)
                    triggerRef.current?.focus()
                  }}
                  role="menuitem"
                  tabIndex={-1}
                  type="button"
                >
                  {item.icon ? (
                    <span aria-hidden="true" className={styles.icon}>
                      {item.icon}
                    </span>
                  ) : null}
                  <span className={styles.text}>
                    <span className={styles.label}>{item.label}</span>
                    {item.description ? (
                      <span className={styles.description}>
                        {item.description}
                      </span>
                    ) : null}
                  </span>
                </button>
              ))}
            </div>,
            portalTarget,
          )
        : null}
    </>
  )
}
