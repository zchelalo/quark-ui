import { type ButtonHTMLAttributes, forwardRef, type ReactNode } from 'react'
import styles from '@/components/atoms/button/button.module.css'
import { cx } from '@/lib/cx'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'default'
  | 'danger'
  | 'success'
  | 'warning'
  | 'ghost'

export type ButtonAppearance = 'filled' | 'outlined'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  appearance?: ButtonAppearance
  size?: ButtonSize
  fullWidth?: boolean
  /**
   * Grows slightly on hover without changing layout. Disabled buttons and
   * reduced-motion users keep their size.
   */
  scaleOnHover?: boolean
  children?: ReactNode
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: styles.variantPrimary,
  secondary: styles.variantSecondary,
  default: styles.variantDefault,
  danger: styles.variantDanger,
  success: styles.variantSuccess,
  warning: styles.variantWarning,
  ghost: styles.variantGhost,
}

const appearanceClasses: Record<ButtonAppearance, string> = {
  filled: styles.appearanceFilled,
  outlined: styles.appearanceOutlined,
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = 'primary',
      appearance = 'filled',
      size = 'md',
      fullWidth = false,
      scaleOnHover = false,
      type = 'button',
      className,
      children,
      ...props
    },
    ref,
  ) {
    return (
      <button
        {...props}
        ref={ref}
        type={type}
        className={cx(
          styles.root,
          variantClasses[variant],
          appearanceClasses[appearance],
          sizeClasses[size],
          fullWidth && styles.fullWidth,
          scaleOnHover && styles.scaleOnHover,
          className,
        )}
      >
        {children}
      </button>
    )
  },
)
