import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import type { ControlSurface } from '@/components/atoms/control-surface/control-surface'
import { FlexBox } from '@/components/atoms/flex-box'
import styles from '@/components/molecules/card/card.module.css'
import { cx } from '@/lib/cx'

export interface CardProps extends HTMLAttributes<HTMLElement> {
  controlSurface?: ControlSurface
  header?: ReactNode
  footer?: ReactNode
  /**
   * Visual affordance for cards whose primary action lives outside the card
   * (for example, a wrapping link). Card never turns itself into a button.
   */
  clickable?: boolean
}

export const Card = forwardRef<HTMLElement, CardProps>(function Card(
  {
    controlSurface = 'onSurface',
    header,
    footer,
    clickable = false,
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    <FlexBox
      {...props}
      ref={ref}
      controlSurface={controlSurface}
      direction="column"
      justifyContent="start"
      alignItems="stretch"
      gap={4}
      padding={4}
      className={cx(styles.root, clickable && styles.isClickable, className)}
    >
      {header ? (
        <FlexBox
          direction="row"
          justifyContent="start"
          alignItems="center"
          gap={2}
          className={styles.section}
        >
          {header}
        </FlexBox>
      ) : null}
      <FlexBox
        direction="row"
        justifyContent="start"
        alignItems="start"
        className={styles.body}
      >
        {children}
      </FlexBox>
      {footer ? (
        <FlexBox
          direction="row"
          justifyContent="start"
          alignItems="center"
          gap={2}
          className={styles.section}
        >
          {footer}
        </FlexBox>
      ) : null}
    </FlexBox>
  )
})
