import type { KeyboardEvent, ReactNode, RefObject } from 'react'
import styles from '@/components/molecules/select/select.module.css'
import { ChevronIcon } from '@/components/molecules/select/select-icons'
import { cx } from '@/lib/cx'
import type { ControlSize } from '@/types/control'

const sizeClasses: Record<ControlSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

export interface SelectTriggerProps {
  activeOptionId?: string
  ariaDescribedBy?: string
  ariaInvalid?: boolean | 'true' | 'false'
  ariaLabel?: string
  ariaLabelledBy?: string
  ariaRequired?: boolean | 'true' | 'false'
  controlSize: ControlSize
  disabled: boolean
  displayLabel: ReactNode
  id?: string
  isPlaceholder: boolean
  listId: string
  onClick: () => void
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
  open: boolean
  showList: boolean
  triggerClassName?: string
  triggerRef: RefObject<HTMLButtonElement | null>
}

export function SelectTrigger({
  activeOptionId,
  ariaDescribedBy,
  ariaInvalid,
  ariaLabel,
  ariaLabelledBy,
  ariaRequired,
  controlSize,
  disabled,
  displayLabel,
  id,
  isPlaceholder,
  listId,
  onClick,
  onKeyDown,
  open,
  showList,
  triggerClassName,
  triggerRef,
}: SelectTriggerProps) {
  return (
    <button
      {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
      {...(ariaLabelledBy ? { 'aria-labelledby': ariaLabelledBy } : {})}
      aria-activedescendant={showList ? activeOptionId : undefined}
      aria-controls={showList ? listId : undefined}
      aria-describedby={ariaDescribedBy}
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-invalid={ariaInvalid}
      aria-required={ariaRequired}
      className={cx(
        styles.trigger,
        sizeClasses[controlSize],
        open && styles.isOpen,
        disabled && styles.isDisabled,
        triggerClassName,
      )}
      disabled={disabled}
      id={id}
      onClick={onClick}
      onKeyDown={onKeyDown}
      ref={triggerRef}
      role="combobox"
      type="button"
    >
      <span className={cx(styles.value, isPlaceholder && styles.isPlaceholder)}>
        {displayLabel}
      </span>
      <span className={styles.chevron}>
        <ChevronIcon />
      </span>
    </button>
  )
}
