import { forwardRef, type HTMLAttributes } from 'react'
import styles from '@/components/atoms/skeleton/skeleton.module.css'
import { cx } from '@/lib/cx'

export type SkeletonVariant = 'text' | 'block' | 'circle'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant
}

const variantClasses: Record<SkeletonVariant, string> = {
  text: styles.variantText,
  block: styles.variantBlock,
  circle: styles.variantCircle,
}

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  function Skeleton({ variant = 'text', className, ...props }, ref) {
    return (
      <div
        {...props}
        ref={ref}
        aria-hidden="true"
        className={cx(styles.root, variantClasses[variant], className)}
      />
    )
  },
)
