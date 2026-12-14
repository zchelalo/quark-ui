import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  useId,
  useState,
} from 'react'
import styles from '@/components/molecules/switch/switch.module.css'
import { cx } from '@/lib/cx'

export interface SwitchProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'onChange' | 'role' | 'type'
  > {
  description?: ReactNode
  label: ReactNode
  onCheckedChange?: (checked: boolean) => void
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    checked,
    className,
    defaultChecked,
    description,
    disabled = false,
    label,
    onCheckedChange,
    ...props
  },
  ref,
) {
  const inputId = useId()
  const labelId = useId()
  const descriptionId = useId()
  const controlled = checked !== undefined
  const [internalChecked, setInternalChecked] = useState(
    defaultChecked ?? false,
  )
  const isChecked = controlled ? checked : internalChecked

  return (
    <label className={cx(styles.root, className)} htmlFor={inputId}>
      <input
        {...props}
        ref={ref}
        aria-checked={isChecked}
        aria-describedby={description ? descriptionId : undefined}
        aria-labelledby={labelId}
        checked={isChecked}
        className={styles.input}
        disabled={disabled}
        id={inputId}
        onChange={(event) => {
          if (!controlled) {
            setInternalChecked(event.target.checked)
          }
          onCheckedChange?.(event.target.checked)
        }}
        role="switch"
        type="checkbox"
      />
      <span aria-hidden="true" className={styles.track} />
      <span className={styles.text}>
        <span className={styles.label} id={labelId}>
          {label}
        </span>
        {description ? (
          <span className={styles.description} id={descriptionId}>
            {description}
          </span>
        ) : null}
      </span>
    </label>
  )
})
