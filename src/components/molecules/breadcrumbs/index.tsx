import { forwardRef, type HTMLAttributes } from 'react'
import styles from '@/components/molecules/breadcrumbs/breadcrumbs.module.css'
import { cx } from '@/lib/cx'

export interface BreadcrumbItem {
  href?: string
  label: string
}

export interface BreadcrumbsProps extends HTMLAttributes<HTMLElement> {
  items: BreadcrumbItem[]
  label?: string
}

export const Breadcrumbs = forwardRef<HTMLElement, BreadcrumbsProps>(
  function Breadcrumbs(
    { className, items, label = 'Migas de pan', ...props },
    ref,
  ) {
    return (
      <nav
        {...props}
        ref={ref}
        aria-label={label}
        className={cx(styles.root, className)}
      >
        <ol className={styles.list}>
          {items.map((item, index) => {
            const current = index === items.length - 1
            const itemClassName = cx(styles.label, current && styles.isCurrent)

            return (
              <li className={styles.item} key={item.href ?? item.label}>
                {index > 0 ? (
                  <span aria-hidden="true" className={styles.separator}>
                    /
                  </span>
                ) : null}
                {item.href ? (
                  <a
                    aria-current={current ? 'page' : undefined}
                    className={cx(styles.link, itemClassName)}
                    href={item.href}
                  >
                    {item.label}
                  </a>
                ) : (
                  <span
                    aria-current={current ? 'page' : undefined}
                    className={itemClassName}
                  >
                    {item.label}
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
    )
  },
)
