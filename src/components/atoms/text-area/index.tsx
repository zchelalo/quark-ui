import { forwardRef, type TextareaHTMLAttributes } from 'react'
import styles from '@/components/atoms/text-area/text-area.module.css'
import { cx } from '@/lib/cx'
import type { ControlSize } from '@/types/control'

export interface TextAreaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  controlSize?: ControlSize
  error?: boolean
  resize?: 'none' | 'vertical' | 'both'
}

const sizeClasses: Record<ControlSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

const resizeClasses = {
  none: styles.resizeNone,
  vertical: styles.resizeVertical,
  both: styles.resizeBoth,
} as const

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(
    {
      controlSize = 'md',
      error = false,
      resize = 'vertical',
      className,
      ...props
    },
    ref,
  ) {
    return (
      <textarea
        {...props}
        ref={ref}
        aria-invalid={error ? true : props['aria-invalid']}
        className={cx(
          styles.root,
          sizeClasses[controlSize],
          resizeClasses[resize],
          error && styles.isError,
          className,
        )}
      />
    )
  },
)
