import { forwardRef, type HTMLAttributes } from 'react'
import styles from '@/components/atoms/separator/separator.module.css'
import { cx } from '@/lib/cx'

export type SeparatorOrientation = 'horizontal' | 'vertical'
export type SeparatorSpacing = 'none' | 'sm' | 'md' | 'lg'

export interface SeparatorProps extends HTMLAttributes<HTMLHRElement> {
  orientation?: SeparatorOrientation
  spacing?: SeparatorSpacing
}

const orientationClasses: Record<SeparatorOrientation, string> = {
  horizontal: styles.orientationHorizontal,
  vertical: styles.orientationVertical,
}

const spacingClasses: Record<SeparatorSpacing, string> = {
  none: styles.spacingNone,
  sm: styles.spacingSm,
  md: styles.spacingMd,
  lg: styles.spacingLg,
}

export const Separator = forwardRef<HTMLHRElement, SeparatorProps>(
  function Separator(
    { orientation = 'horizontal', spacing = 'md', className, ...props },
    ref,
  ) {
    return (
      <hr
        {...props}
        ref={ref}
        aria-orientation={orientation}
        className={cx(
          styles.root,
          orientationClasses[orientation],
          spacingClasses[spacing],
          className,
        )}
      />
    )
  },
)
