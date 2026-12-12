import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { FlexBox } from '@/components/atoms/flex-box'
import styles from '@/components/molecules/badge/badge.module.css'
import { cx } from '@/lib/cx'

export type BadgeVariant =
  'default' | 'primary' | 'secondary' | 'success' | 'danger' | 'warning'

export interface BadgeProps extends HTMLAttributes<HTMLElement> {
  variant?: BadgeVariant
  icon?: ReactNode
}

const variantClasses: Record<BadgeVariant, string> = {
  default: styles.variantDefault,
  primary: styles.variantPrimary,
  secondary: styles.variantSecondary,
  success: styles.variantSuccess,
  danger: styles.variantDanger,
  warning: styles.variantWarning,
}

export const Badge = forwardRef<HTMLElement, BadgeProps>(function Badge(
  { variant = 'default', icon, className, children, ...props },
  ref,
) {
  return (
    <FlexBox
      {...props}
      ref={ref}
      direction="row"
      justifyContent="center"
      alignItems="center"
      gap={icon ? 1 : 0}
      padding={0}
      className={cx(styles.root, variantClasses[variant], className)}
    >
      {children}
      {icon}
    </FlexBox>
  )
})
