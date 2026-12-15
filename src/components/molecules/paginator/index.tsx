import { forwardRef, type HTMLAttributes } from 'react'
import { Button } from '@/components/atoms/button'
import styles from '@/components/molecules/paginator/paginator.module.css'
import { cx } from '@/lib/cx'

export interface PaginatorProps extends HTMLAttributes<HTMLDivElement> {
  hasPrevious: boolean
  hasNext: boolean
  onPrevious?: () => void
  onNext?: () => void
  isPending?: boolean
  pageIndex?: number
  pageCount?: number
  rowCount?: number
  previousLabel?: string
  nextLabel?: string
  pageLabel?: (page: number, total: number) => string
  rowCountLabel?: (count: number) => string
  justifyContent?: 'start' | 'center' | 'end'
  showNavigation?: 'available' | 'always'
}

function ChevronLeftIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

const justifyClasses = {
  start: styles.justifyStart,
  center: styles.justifyCenter,
  end: styles.justifyEnd,
} as const

export const Paginator = forwardRef<HTMLDivElement, PaginatorProps>(
  function Paginator(
    {
      hasPrevious,
      hasNext,
      onPrevious,
      onNext,
      isPending = false,
      pageIndex,
      pageCount,
      rowCount,
      previousLabel = 'Anterior',
      nextLabel = 'Siguiente',
      pageLabel = (page, total) => `Página ${page} de ${total}`,
      rowCountLabel = (count) => `${count} registros`,
      justifyContent = 'end',
      showNavigation = 'available',
      className,
      ...props
    },
    ref,
  ) {
    const hasPageInfo =
      pageIndex !== undefined && pageCount !== undefined && pageCount > 0
    const hasRows = rowCount !== undefined
    const showPrevious = hasPrevious || showNavigation === 'always'
    const showNext = hasNext || showNavigation === 'always'

    if (!showPrevious && !showNext && !hasPageInfo && !hasRows) {
      return null
    }

    return (
      <div
        {...props}
        ref={ref}
        aria-busy={isPending || undefined}
        className={cx(styles.root, justifyClasses[justifyContent], className)}
      >
        {hasRows || hasPageInfo ? (
          <span className={styles.info}>
            {hasPageInfo ? (
              <span>{pageLabel(pageIndex + 1, pageCount)}</span>
            ) : null}
            {hasPageInfo && hasRows ? (
              <span aria-hidden="true" className={styles.divider}>
                ·
              </span>
            ) : null}
            {hasRows ? <span>{rowCountLabel(rowCount)}</span> : null}
          </span>
        ) : null}

        <div className={styles.actions}>
          {showPrevious ? (
            <Button
              appearance="outlined"
              disabled={isPending || !hasPrevious}
              onClick={() => onPrevious?.()}
              size="sm"
              type="button"
              variant="default"
            >
              <span className={styles.chevron}>
                <ChevronLeftIcon />
              </span>
              {previousLabel}
            </Button>
          ) : null}
          {showNext ? (
            <Button
              appearance="outlined"
              disabled={isPending || !hasNext}
              onClick={() => onNext?.()}
              size="sm"
              type="button"
              variant="default"
            >
              {nextLabel}
              <span className={styles.chevron}>
                <ChevronRightIcon />
              </span>
            </Button>
          ) : null}
        </div>
      </div>
    )
  },
)
