import {
  type FieldsetHTMLAttributes,
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  useId,
  useState,
} from 'react'
import styles from '@/components/molecules/radio-group/radio-group.module.css'
import {
  RadioGroupContext,
  useRadioGroup,
} from '@/components/molecules/radio-group/radio-group-context'
import { cx } from '@/lib/cx'

export interface RadioGroupProps
  extends Omit<
    FieldsetHTMLAttributes<HTMLFieldSetElement>,
    'onChange' | 'defaultValue'
  > {
  defaultValue?: string
  disabled?: boolean
  label?: string
  name?: string
  onValueChange?: (value: string) => void
  orientation?: 'horizontal' | 'vertical'
  value?: string
}

export const RadioGroup = forwardRef<HTMLFieldSetElement, RadioGroupProps>(
  function RadioGroup(
    {
      children,
      className,
      defaultValue,
      disabled = false,
      label = 'Opciones',
      name,
      onValueChange,
      orientation = 'vertical',
      value: controlledValue,
      ...props
    },
    ref,
  ) {
    const generatedName = useId()
    const [internalValue, setInternalValue] = useState<string | undefined>(
      defaultValue,
    )
    const controlled = controlledValue !== undefined
    const value = controlled ? controlledValue : internalValue

    const select = (nextValue: string) => {
      if (nextValue === value) {
        return
      }
      if (!controlled) {
        setInternalValue(nextValue)
      }
      onValueChange?.(nextValue)
    }

    return (
      <RadioGroupContext.Provider
        value={{
          disabled,
          name: name ?? `radio-group-${generatedName}`,
          select,
          value,
        }}
      >
        <fieldset
          {...props}
          ref={ref}
          className={cx(styles.root, className)}
          data-orientation={orientation}
        >
          <legend className={styles.legend}>{label}</legend>
          <div className={styles.options}>{children}</div>
        </fieldset>
      </RadioGroupContext.Provider>
    )
  },
)

export interface RadioGroupItemProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'checked' | 'defaultChecked' | 'name' | 'onChange' | 'type' | 'value'
  > {
  description?: ReactNode
  label: ReactNode
  value: string
}

export const RadioGroupItem = forwardRef<HTMLInputElement, RadioGroupItemProps>(
  function RadioGroupItem(
    { className, description, disabled = false, label, value, ...props },
    ref,
  ) {
    const context = useRadioGroup()
    const inputId = useId()
    const labelId = useId()
    const descriptionId = useId()
    const isDisabled = disabled || context.disabled
    const checked = context.value === value

    return (
      <label className={styles.item} htmlFor={inputId}>
        <input
          {...props}
          ref={ref}
          aria-describedby={description ? descriptionId : undefined}
          aria-labelledby={labelId}
          checked={checked}
          className={cx(styles.input, className)}
          disabled={isDisabled}
          id={inputId}
          name={context.name}
          onChange={() => context.select(value)}
          type="radio"
          value={value}
        />
        <span aria-hidden="true" className={styles.control} />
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
  },
)
