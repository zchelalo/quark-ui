import { createElement, forwardRef, type HTMLAttributes } from 'react'
import '@/app/typography.css'
import styles from '@/components/atoms/title/title.module.css'
import { cx } from '@/lib/cx'
import { typographyClassNames } from '@/lib/typography'
import type { TypographyProps } from '@/types/typography'

export type TitleVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

export interface TitleProps
  extends HTMLAttributes<HTMLHeadingElement>,
    TypographyProps {
  variant?: TitleVariant
}

export const Title = forwardRef<HTMLHeadingElement, TitleProps>(function Title(
  {
    variant = 'h1',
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
