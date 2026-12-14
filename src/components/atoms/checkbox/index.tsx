import {
  forwardRef,
  type InputHTMLAttributes,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react'
import styles from '@/components/atoms/checkbox/checkbox.module.css'
import { cx } from '@/lib/cx'

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  error?: boolean
  indeterminate?: boolean
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox(
    {
      error = false,
      disabled = false,
      indeterminate = false,
      className,
      ...props
    },
    ref,
  ) {
    const inputRef = useRef<HTMLInputElement>(null)
    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement, [])

    useEffect(() => {
      if (inputRef.current) {
        inputRef.current.indeterminate = indeterminate
      }
    }, [indeterminate])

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
          ref={inputRef}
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
