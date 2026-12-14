import {
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useState,
} from 'react'
import styles from '@/components/molecules/avatar/avatar.module.css'
import { cx } from '@/lib/cx'

export type AvatarSize = 'sm' | 'md' | 'lg'
export type AvatarShape = 'circle' | 'square'

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  alt?: string
  fallback?: ReactNode
  name: string
  shape?: AvatarShape
  size?: AvatarSize
  src?: string
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]
  const last = parts.length > 1 ? parts[parts.length - 1] : undefined
  const letters = [first, last]
    .filter((part): part is string => part !== undefined)
    .map((part) => Array.from(part)[0] ?? '')
    .join('')
  return letters.toUpperCase() || '?'
}

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  {
    alt,
    className,
    fallback,
    name,
    shape = 'circle',
    size = 'md',
    src,
    ...props
  },
  ref,
) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (src !== undefined) {
      setFailed(false)
    }
  }, [src])

  const showImage = Boolean(src) && !failed

  return (
    <span
      {...props}
      ref={ref}
      className={cx(styles.root, className)}
      data-shape={shape}
      data-size={size}
    >
      {showImage ? (
        <img
          alt={alt ?? name}
          className={styles.image}
          onError={() => setFailed(true)}
          src={src}
        />
      ) : (
        <span aria-label={name} className={styles.fallback} role="img">
          {fallback ?? initialsFor(name)}
        </span>
      )}
    </span>
  )
})
