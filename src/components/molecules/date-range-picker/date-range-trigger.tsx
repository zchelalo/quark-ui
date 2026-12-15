import type { KeyboardEvent, Ref } from 'react'
import styles from '@/components/molecules/date-range-picker/date-range-picker.module.css'
import type { DateRange } from '@/components/molecules/date-range-picker/types'
import { dateKey } from '@/lib/date-utils'

export interface DateRangeTriggerProps {
  ariaDescribedBy?: string
  ariaInvalid?: boolean | 'true' | 'false'
  disabled: boolean
  display: string
  id?: string
  isRequired: boolean
  label: string
  name?: string
  onClick: () => void
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
  panelId: string
  panelOpen: boolean
  requiredHintId: string
  selected: DateRange
  triggerRef: Ref<HTMLButtonElement>
}

export function DateRangeTrigger({
  ariaDescribedBy,
  ariaInvalid,
  disabled,
  display,
  id,
  isRequired,
  label,
  name,
  onClick,
  onKeyDown,
  panelId,
  panelOpen,
  requiredHintId,
  selected,
  triggerRef,
}: DateRangeTriggerProps) {
  return (
    <>
      <button
        {...(id ? { id } : {})}
        aria-controls={panelOpen ? panelId : undefined}
        aria-describedby={ariaDescribedBy}
        aria-expanded={panelOpen}
        aria-haspopup="dialog"
        aria-invalid={ariaInvalid}
        aria-label={`${label}: ${display}`}
        className={styles.trigger}
        disabled={disabled}
        onClick={onClick}
        onKeyDown={onKeyDown}
        ref={triggerRef}
        type="button"
      >
        <span
          className={
            selected.start || selected.end ? styles.value : styles.placeholder
          }
        >
          {display}
        </span>
        <span aria-hidden="true" className={styles.chevron}>
          <svg
            fill="none"
            focusable="false"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <title>Mostrar calendario</title>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>
      {isRequired ? (
        <span className={styles.srOnly} id={requiredHintId}>
          Obligatorio
        </span>
      ) : null}
      {name ? (
        <>
          <input
            name={`${name}-start`}
            type="hidden"
            value={selected.start ? dateKey(selected.start) : ''}
          />
          <input
            name={`${name}-end`}
            type="hidden"
            value={selected.end ? dateKey(selected.end) : ''}
          />
        </>
      ) : null}
    </>
  )
}
