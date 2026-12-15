import {
  Children,
  cloneElement,
  forwardRef,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'
import { Label } from '@/components/atoms/label'
import { Text } from '@/components/atoms/text'
import styles from '@/components/molecules/field/field.module.css'
import { cx } from '@/lib/cx'

interface FieldControlProps {
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  'aria-required'?: boolean | 'true' | 'false'
}

export interface FieldProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  id: string
  label: ReactNode
  description?: ReactNode
  error?: ReactNode
  required?: boolean
  children: ReactElement<FieldControlProps>
}

export const Field = forwardRef<HTMLDivElement, FieldProps>(function Field(
  {
    id,
    label,
    description,
    error,
    required = false,
    className,
    children,
    ...props
  },
  ref,
) {
  const control = Children.only(children)
  const controlId = control.props.id ?? id
  const descriptionId = description ? `${controlId}-description` : undefined
  const errorId = error ? `${controlId}-error` : undefined
  const describedBy =
    [control.props['aria-describedby'], descriptionId, errorId]
      .filter(Boolean)
      .join(' ') || undefined

  const fieldControl = cloneElement(control, {
    id: controlId,
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : control.props['aria-invalid'],
    'aria-required': required ? true : control.props['aria-required'],
  })

  return (
    <div {...props} ref={ref} className={cx(styles.root, className)}>
      <Label htmlFor={controlId}>
        {label}
        {required ? (
          <span aria-hidden="true" className={styles.required}>
            *
          </span>
        ) : null}
      </Label>
      {fieldControl}
      {description ? (
        <Text
          id={descriptionId}
          variant="p"
          typographySize="small"
          className={styles.description}
        >
          {description}
        </Text>
      ) : null}
      {error ? (
        <Text
          id={errorId}
          role="alert"
          variant="p"
          typographySize="small"
          className={styles.error}
        >
          {error}
        </Text>
      ) : null}
    </div>
  )
})
