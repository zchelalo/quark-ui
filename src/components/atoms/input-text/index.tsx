import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { EyeIcon, EyeOffIcon } from '@/components/atoms/input-text/eye-icons'
import styles from '@/components/atoms/input-text/input-text.module.css'
import { cx } from '@/lib/cx'
import type { ControlSize } from '@/types/control'

export interface InputTextProps extends InputHTMLAttributes<HTMLInputElement> {
  controlSize?: ControlSize
  error?: boolean
  iconEnd?: ReactNode
  iconStart?: ReactNode
  isPasswordField?: boolean
  showPasswordLabel?: string
  hidePasswordLabel?: string
}

const sizeClasses: Record<ControlSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

export const InputText = forwardRef<HTMLInputElement, InputTextProps>(
  function InputText(
    {
      controlSize = 'md',
      error = false,
      iconEnd,
      iconStart,
      isPasswordField = false,
      showPasswordLabel = 'Mostrar contraseña',
      hidePasswordLabel = 'Ocultar contraseña',
      disabled = false,
      className,
      id,
      type,
      ...props
    },
    ref,
  ) {
    const [showPassword, setShowPassword] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)
    const selectionRef = useRef<{
      start: number | null
      end: number | null
    } | null>(null)

    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement, [])

    // Restore focus and selection after React swaps the input type.
    // biome-ignore lint/correctness/useExhaustiveDependencies: showPassword changes the DOM type.
    useLayoutEffect(() => {
      const selection = selectionRef.current
      const input = inputRef.current

      if (!selection || !input) {
        return
      }

      input.focus()
      const start = selection.start ?? 0
      input.setSelectionRange(start, selection.end ?? start)
      selectionRef.current = null
    }, [showPassword])

    const inputType = isPasswordField
      ? showPassword
        ? 'text'
        : 'password'
      : (type ?? 'text')
    const hasEndIcon = Boolean(iconEnd)
    const hasStartIcon = Boolean(iconStart)

    const togglePassword = () => {
      const input = inputRef.current
      if (input) {
        selectionRef.current = {
          start: input.selectionStart,
          end: input.selectionEnd,
        }
      }
      setShowPassword((current) => !current)
    }

    return (
      <div className={cx(styles.root, disabled && styles.isDisabled)}>
        <input
          {...props}
          ref={inputRef}
          id={id ?? props.name}
          type={inputType}
          disabled={disabled}
          aria-invalid={error ? true : props['aria-invalid']}
          className={cx(
            styles.input,
            sizeClasses[controlSize],
            hasStartIcon && styles.hasStartIcon,
            hasEndIcon && styles.hasEndIcon,
            isPasswordField && styles.hasPasswordButton,
            hasEndIcon && isPasswordField && styles.hasEndIconAndPassword,
            error && styles.isError,
            className,
          )}
        />
        {hasStartIcon ? (
          <span aria-hidden="true" className={styles.iconStart}>
            {iconStart}
          </span>
        ) : null}
        {hasEndIcon ? (
          <span
            aria-hidden="true"
            className={cx(
              styles.iconEnd,
              isPasswordField && styles.iconEndWithPassword,
            )}
          >
            {iconEnd}
          </span>
        ) : null}
        {isPasswordField ? (
          <button
            aria-label={showPassword ? hidePasswordLabel : showPasswordLabel}
            aria-pressed={showPassword}
            className={styles.passwordButton}
            disabled={disabled}
            onClick={togglePassword}
            type="button"
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        ) : null}
      </div>
    )
  },
)
