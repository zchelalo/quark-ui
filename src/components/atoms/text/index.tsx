import { createElement, forwardRef, type HTMLAttributes } from 'react'
import '@/app/typography.css'
import styles from '@/components/atoms/text/text.module.css'
import { cx } from '@/lib/cx'
import { typographyClassNames } from '@/lib/typography'
import type { TypographyProps } from '@/types/typography'

export type TextVariant = 'p' | 'span'

export interface TextProps
  extends HTMLAttributes<HTMLElement>,
    TypographyProps {
  variant?: TextVariant
}

export const Text = forwardRef<HTMLElement, TextProps>(function Text(
  {
    variant = 'p',
    typographyWeight = 'normal',
    typographySize = 'normal',
    typographyTextStyle = 'normal',
    className,
    children,
    ...props
  },
  ref,
) {
  return createElement(
    variant,
    {
      ...props,
      ref,
      className: cx(
        styles.root,
        typographyClassNames({
          typographyWeight,
          typographySize,
          typographyTextStyle,
        }),
        className,
      ),
    },
    children,
  )
})
