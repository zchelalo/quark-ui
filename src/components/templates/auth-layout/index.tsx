import type { ReactNode } from 'react'
import styles from '@/components/templates/auth-layout/auth-layout.module.css'
import { cx } from '@/lib/cx'

export interface AuthLayoutProps {
  as?: 'main' | 'div'
  children: ReactNode
  className?: string
  contentClassName?: string
  fullHeight?: boolean
  intro?: ReactNode
}

export function AuthLayout({
  as = 'main',
  children,
  className,
  contentClassName,
  fullHeight = true,
  intro,
}: AuthLayoutProps) {
  const Root = as === 'div' ? 'div' : 'main'

  return (
    <Root
      className={cx(
        styles.root,
        fullHeight && styles.fullHeight,
        !intro && styles.single,
        className,
      )}
    >
      <div
        className={cx(
          styles.inner,
          intro ? styles.withIntro : styles.singleInner,
        )}
      >
        {intro ? <div className={styles.intro}>{intro}</div> : null}
        <div className={cx(styles.content, contentClassName)}>{children}</div>
      </div>
    </Root>
  )
}
