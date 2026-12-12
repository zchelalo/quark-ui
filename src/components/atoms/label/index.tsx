import { forwardRef, type LabelHTMLAttributes } from 'react'
import '@/app/typography.css'
import styles from '@/components/atoms/label/label.module.css'
import { cx } from '@/lib/cx'
import { typographyClassNames } from '@/lib/typography'
import type { TypographyProps } from '@/types/typography'

export type LabelProps = LabelHTMLAttributes<HTMLLabelElement> & TypographyProps

export const Label = forwardRef<HTMLLabelElement, LabelProps>(function Label(
  {
    typographyWeight = 'normal',
    typographySize = 'normal',
    typographyTextStyle = 'normal',
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: Field and consumers provide htmlFor.
    <label
      {...props}
      ref={ref}
      className={cx(
        styles.root,
        typographyClassNames({
          typographyWeight,
          typographySize,
          typographyTextStyle,
        }),
        className,
      )}
    >
      {children}
    </label>
  )
})
