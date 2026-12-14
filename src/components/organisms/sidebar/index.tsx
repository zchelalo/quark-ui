import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/atoms/button'
import styles from '@/components/organisms/sidebar/sidebar.module.css'
import { cx } from '@/lib/cx'

export interface SidebarProps {
  className?: string
  closeLabel?: string
  defaultOpen?: boolean
  navigation: ReactNode
  navigationLabel?: string
  onOpenChange?: (open: boolean) => void
  open?: boolean
  openLabel?: string
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={styles.toggleIcon}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      {open ? (
        <path d="m6 6 12 12M18 6 6 18" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" />
      )}
    </svg>
  )
}

function isNarrowViewport(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(max-width: 960px)').matches
  }
  return window.innerWidth <= 960
}

export function Sidebar({
  className,
  closeLabel = 'Cerrar',
  defaultOpen = false,
  navigation,
  navigationLabel = 'Navegación lateral',
  onOpenChange,
  open,
  openLabel = 'Menú',
}: SidebarProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const controlled = open !== undefined
  const isOpen = controlled ? open : internalOpen
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  const setOpen = (next: boolean) => {
    if (next === isOpen) {
      return
    }
    if (!controlled) {
      setInternalOpen(next)
    }
    onOpenChange?.(next)
  }

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        !isNarrowViewport() ||
        !(event.target instanceof Node) ||
        !rootRef.current?.contains(event.target)
      ) {
        return
      }
      event.preventDefault()
      if (!controlled) {
        setInternalOpen(false)
      }
      onOpenChange?.(false)
      toggleRef.current?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [controlled, isOpen, onOpenChange])

  return (
    <div
      className={cx(styles.root, className)}
      data-open={isOpen ? 'true' : 'false'}
      ref={rootRef}
    >
      <Button
        aria-controls={panelId}
        aria-expanded={isOpen}
        appearance="outlined"
        className={styles.toggle}
        onClick={() => setOpen(!isOpen)}
        ref={toggleRef}
        size="sm"
        type="button"
        variant="default"
      >
        <MenuIcon open={isOpen} />
        {isOpen ? closeLabel : openLabel}
      </Button>
      <div className={styles.panel} id={panelId}>
        <nav aria-label={navigationLabel} className={styles.navigation}>
          {navigation}
        </nav>
      </div>
    </div>
  )
}
