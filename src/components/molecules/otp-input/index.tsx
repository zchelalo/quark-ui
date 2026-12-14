import {
  type ChangeEvent,
  type ClipboardEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import styles from '@/components/molecules/otp-input/otp-input.module.css'
import { cx } from '@/lib/cx'
import type { ControlSize } from '@/types/control'

export type OtpInputMode = 'numeric' | 'text'

export interface OtpInputProps {
  autoFocus?: boolean
  className?: string
  controlSize?: ControlSize
  defaultValue?: string
  description?: ReactNode
  disabled?: boolean
  error?: ReactNode
  label: string
  length?: number
  mode?: OtpInputMode
  name?: string
  onChange?: (value: string) => void
  onComplete?: (value: string) => void
  value?: string
}

const sizeClasses: Record<ControlSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

function sanitizeValue(
  raw: string,
  length: number,
  mode: OtpInputMode,
): string {
  const cleaned =
    mode === 'numeric' ? raw.replace(/\D/g, '') : raw.replace(/\s/g, '')
  return cleaned.slice(0, length)
}

export const OtpInput = forwardRef<HTMLFieldSetElement, OtpInputProps>(
  function OtpInput(
    {
      autoFocus = false,
      className,
      controlSize = 'md',
      defaultValue = '',
      description,
      disabled = false,
      error,
      label,
      length = 6,
      mode = 'numeric',
      name,
      onChange,
      onComplete,
      value: controlledValue,
    },
    ref,
  ) {
    const safeLength = Math.max(1, Math.floor(length))
    const controlled = controlledValue !== undefined
    const [internalValue, setInternalValue] = useState(() =>
      sanitizeValue(defaultValue, safeLength, mode),
    )
    const currentValue = controlled
      ? sanitizeValue(String(controlledValue ?? ''), safeLength, mode)
      : sanitizeValue(internalValue, safeLength, mode)
    const chars = Array.from(
      { length: safeLength },
      (_, index) => currentValue[index] ?? '',
    )
    const inputsRef = useRef<Array<HTMLInputElement | null>>([])
    const labelId = useId()
    const descriptionId = useId()
    const errorId = useId()
    const describedBy =
      [description ? descriptionId : null, error ? errorId : null]
        .filter(Boolean)
        .join(' ') || undefined

    const focusCell = useCallback(
      (index: number) => {
        const target = Math.max(0, Math.min(safeLength - 1, index))
        const input = inputsRef.current[target]
        input?.focus()
        input?.select()
      },
      [safeLength],
    )

    useEffect(() => {
      if (autoFocus) {
        focusCell(0)
      }
    }, [autoFocus, focusCell])

    const commit = (nextChars: string[]) => {
      const nextValue = sanitizeValue(nextChars.join(''), safeLength, mode)
      if (nextValue === currentValue) {
        return
      }
      if (!controlled) {
        setInternalValue(nextValue)
      }
      onChange?.(nextValue)
      if (
        nextValue.length === safeLength &&
        nextChars.length === safeLength &&
        nextChars.every(Boolean)
      ) {
        onComplete?.(nextValue)
      }
    }

    const handleChange = (
      index: number,
      event: ChangeEvent<HTMLInputElement>,
    ) => {
      const sanitized = sanitizeValue(
        event.currentTarget.value,
        safeLength,
        mode,
      )
      if (sanitized.length === 0) {
        const next = [...chars]
        next[index] = ''
        commit(next)
        return
      }
      if (sanitized.length > 1) {
        const start = sanitized.length >= safeLength ? 0 : index
        const next = [...chars]
        for (
          let offset = 0;
          offset < sanitized.length && start + offset < safeLength;
          offset += 1
        ) {
          next[start + offset] = sanitized[offset] ?? ''
        }
        commit(next)
        focusCell(Math.min(start + sanitized.length, safeLength - 1))
        return
      }
      const next = [...chars]
      next[index] = sanitized[0] ?? ''
      commit(next)
      if (index < safeLength - 1) {
        focusCell(index + 1)
      }
    }

    const handleKeyDown = (
      index: number,
      event: KeyboardEvent<HTMLInputElement>,
    ) => {
      if (disabled) {
        return
      }
      if (event.key === 'Backspace') {
        event.preventDefault()
        const next = [...chars]
        if (chars[index]) {
          next[index] = ''
          commit(next)
        } else if (index > 0) {
          next[index - 1] = ''
          commit(next)
          focusCell(index - 1)
        }
        return
      }
      if (event.key === 'Delete') {
        event.preventDefault()
        const next = [...chars]
        next[index] = ''
        commit(next)
        return
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        focusCell(index - 1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        focusCell(index + 1)
      } else if (event.key === 'Home') {
        event.preventDefault()
        focusCell(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        focusCell(safeLength - 1)
      }
    }

    const handlePaste = (
      index: number,
      event: ClipboardEvent<HTMLInputElement>,
    ) => {
      const pasted = sanitizeValue(
        event.clipboardData.getData('text'),
        safeLength,
        mode,
      )
      if (pasted.length === 0) {
        return
      }
      event.preventDefault()
      const start = pasted.length >= safeLength ? 0 : index
      const next = [...chars]
      for (
        let offset = 0;
        offset < pasted.length && start + offset < safeLength;
        offset += 1
      ) {
        next[start + offset] = pasted[offset] ?? ''
      }
      commit(next)
      focusCell(Math.min(start + pasted.length, safeLength - 1))
    }

    const cellName = mode === 'numeric' ? 'Dígito' : 'Carácter'
    const cellKeys = Array.from(
      { length: safeLength },
      (_, index) => `${labelId}-cell-${index}`,
    )

    return (
      <fieldset
        className={cx(
          styles.root,
          sizeClasses[controlSize],
          error ? styles.isError : undefined,
          className,
        )}
        ref={ref}
      >
        <legend className={styles.label}>{label}</legend>
        {description ? (
          <p className={styles.description} id={descriptionId}>
            {description}
          </p>
        ) : null}
        <div className={styles.inputs}>
          {chars.map((char, index) => (
            <input
              aria-describedby={describedBy}
              aria-invalid={error ? true : undefined}
              aria-label={`${cellName} ${index + 1} de ${safeLength}`}
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              className={styles.cell}
              disabled={disabled}
              inputMode={mode === 'numeric' ? 'numeric' : 'text'}
              key={cellKeys[index]}
              maxLength={1}
              onChange={(event) => handleChange(index, event)}
              onFocus={(event) => event.currentTarget.select()}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={(event) => handlePaste(index, event)}
              pattern={mode === 'numeric' ? '[0-9]*' : undefined}
              ref={(node) => {
                inputsRef.current[index] = node
              }}
              type="text"
              value={char}
            />
          ))}
        </div>
        {name ? <input name={name} type="hidden" value={currentValue} /> : null}
        {error ? (
          <p className={styles.error} id={errorId}>
            {error}
          </p>
        ) : null}
      </fieldset>
    )
  },
)
