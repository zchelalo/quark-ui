import {
  autoUpdate,
  computePosition,
  flip,
  offset,
  type Placement,
  shift,
  size,
} from '@floating-ui/dom'
import { type CSSProperties, type RefObject, useEffect, useState } from 'react'

export type FloatingPanelPosition = 'auto' | 'above' | 'below'

export interface UseFloatingPanelOptions {
  open: boolean
  triggerRef: RefObject<HTMLElement | null>
  panelRef: RefObject<HTMLElement | null>
  position?: FloatingPanelPosition
  offset?: number
  viewportPadding?: number
  maxHeight?: number
  matchTriggerWidth?: boolean
}

export interface FloatingPanelResult {
  ready: boolean
  styles: CSSProperties
}

/**
 * Positions a fixed panel next to its trigger. Only the geometry engine comes
 * from Floating UI; markup, state, styles and keyboard behavior stay local.
 */
export function useFloatingPanel({
  open,
  triggerRef,
  panelRef,
  position = 'auto',
  offset: offsetValue = 4,
  viewportPadding = 8,
  maxHeight = 240,
  matchTriggerWidth = false,
}: UseFloatingPanelOptions): FloatingPanelResult {
  const [geometry, setGeometry] = useState<{
    x: number
    y: number
    width?: number
    ready: boolean
  }>({ x: 0, y: 0, ready: false })

  useEffect(() => {
    if (!open) {
      setGeometry((current) =>
        current.ready ? { ...current, ready: false } : current,
      )
      return
    }

    const trigger = triggerRef.current
    const panel = panelRef.current

    if (!trigger || !panel) {
      return
    }

    const placement: Placement =
      position === 'above' ? 'top-start' : 'bottom-start'
    const fallbackPlacements: Placement[] =
      position === 'above'
        ? ['bottom-start']
        : position === 'below'
          ? ['top-start']
          : ['top-start']

    setGeometry((current) => ({ ...current, ready: false }))

    let active = true
    let requestId = 0

    const update = () => {
      const request = ++requestId
      const width = matchTriggerWidth
        ? Math.min(
            trigger.getBoundingClientRect().width,
            window.innerWidth - viewportPadding * 2,
          )
        : undefined

      void computePosition(trigger, panel, {
        placement,
        strategy: 'fixed',
        middleware: [
          offset(offsetValue),
          flip({ padding: viewportPadding, fallbackPlacements }),
          shift({ padding: viewportPadding, crossAxis: true }),
          size({
            padding: viewportPadding,
            apply({ availableHeight, elements }) {
              if (!active || request !== requestId) {
                return
              }
              elements.floating.style.setProperty(
                '--floating-panel-max-height',
                `${Math.min(maxHeight, availableHeight)}px`,
              )
            },
          }),
        ],
      })
        .then(({ x, y }) => {
          if (!active || request !== requestId) {
            return
          }
          setGeometry({ x, y, width, ready: true })
        })
        .catch(() => undefined)
    }

    const cleanup = autoUpdate(trigger, panel, update, {
      ancestorScroll: true,
      ancestorResize: true,
      elementResize: true,
      layoutShift: true,
    })

    return () => {
      active = false
      cleanup()
    }
  }, [
    open,
    position,
    offsetValue,
    viewportPadding,
    maxHeight,
    matchTriggerWidth,
    triggerRef,
    panelRef,
  ])

  return {
    ready: open && geometry.ready,
    styles: {
      position: 'fixed',
      left: geometry.x,
      top: geometry.y,
      width: geometry.width,
      visibility: open && geometry.ready ? 'visible' : 'hidden',
      zIndex: 'var(--z-index-dropdown)',
    },
  }
}
