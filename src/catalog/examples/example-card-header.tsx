import type { ReactNode } from 'react'
import styles from '@/catalog/catalog.module.css'
import { cx } from '@/lib/cx'

interface ExampleCardHeaderProps {
  hint: string
  meta?: ReactNode
  title: string
}

export function ExampleCardHeader({
  hint,
  meta,
  title,
}: ExampleCardHeaderProps) {
  return (
    <div className={styles.exampleCardHeader}>
      <h3 className={styles.cardTitle}>{title}</h3>
      {meta ? <div className={styles.exampleCardMeta}>{meta}</div> : null}
      <p className={cx(styles.cardHint, styles.exampleCardHint)}>{hint}</p>
    </div>
  )
}
