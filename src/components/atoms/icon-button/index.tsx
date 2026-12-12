import { forwardRef, type ReactNode } from 'react'
import {
  Button,
  type ButtonProps,
  type ButtonSize,
} from '@/components/atoms/button'
import styles from '@/components/atoms/icon-button/icon-button.module.css'
import { cx } from '@/lib/cx'

export interface IconButtonProps
  extends Omit<ButtonProps, 'children' | 'fullWidth'> {
  icon: ReactNode
  'aria-label': string
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    { icon, className, size = 'md', variant = 'default', ...props },
    ref,
  ) {
    return (
      <Button
        {...props}
        ref={ref}
        size={size}
        variant={variant}
        className={cx(styles.root, sizeClasses[size], className)}
      >
        {icon}
      </Button>
    )
  },
)
