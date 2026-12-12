import { type AnchorHTMLAttributes, forwardRef } from 'react'
import '@/app/typography.css'
import styles from '@/components/atoms/link/link.module.css'
import { cx } from '@/lib/cx'
import { typographyClassNames } from '@/lib/typography'
import type { TypographyProps } from '@/types/typography'

export interface LinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement>,
    TypographyProps {
  underlined?: boolean
}

/** Useful when a router adapter needs to render its own anchor. */
export const linkClassName = styles.root

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  {
    typographyWeight = 'normal',
    typographySize = 'normal',
    typographyTextStyle = 'normal',
    underlined = true,
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    <a
      {...props}
      ref={ref}
      className={cx(
        styles.root,
        typographyClassNames({
          typographyWeight,
          typographySize,
          typographyTextStyle,
        }),
        underlined && styles.isUnderlined,
        className,
      )}
    >
      {children}
    </a>
  )
})
