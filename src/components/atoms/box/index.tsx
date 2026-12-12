import { createElement, forwardRef, type HTMLAttributes } from 'react'
import styles from '@/components/atoms/box/box.module.css'
import {
  type ControlSurface,
  controlSurfaceClassName,
} from '@/components/atoms/control-surface/control-surface'
import { cx } from '@/lib/cx'

export type BoxVariant =
  'div' | 'section' | 'article' | 'header' | 'footer' | 'main' | 'aside' | 'nav'

export interface BoxProps extends HTMLAttributes<HTMLElement> {
  controlSurface?: ControlSurface
  variant?: BoxVariant
}

/**
 * Semantic container. The ref points at the rendered element type, so a
 * `section` resolves to HTMLElement instead of the hard-coded HTMLDivElement
 * the reference apps declared.
 */
export const Box = forwardRef<HTMLElement, BoxProps>(function Box(
  { variant = 'div', controlSurface, className, ...props },
  ref,
) {
  return createElement(variant, {
    ...props,
    ref,
    className: cx(
      styles.root,
      controlSurfaceClassName(controlSurface),
      className,
    ),
  })
})
