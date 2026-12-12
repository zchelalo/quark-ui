import { forwardRef, type InputHTMLAttributes } from 'react'
import styles from '@/components/atoms/checkbox/checkbox.module.css'
import { cx } from '@/lib/cx'

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  error?: boolean
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox(
    { error = false, disabled = false, className, ...props },
    ref,
  ) {
    return (
      <span
        className={cx(
          styles.root,
          error && styles.isError,
          disabled && styles.isDisabled,
          className,
        )}
      >
        <input
          {...props}
          ref={ref}
          type="checkbox"
          disabled={disabled}
          aria-invalid={error ? true : props['aria-invalid']}
          className={styles.input}
        />
        <span aria-hidden="true" className={styles.control} />
      </span>
    )
  },
)
