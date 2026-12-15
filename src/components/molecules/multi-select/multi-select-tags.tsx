import type { ReactNode } from 'react'
import styles from '@/components/molecules/multi-select/multi-select.module.css'
import { textOf } from '@/components/molecules/multi-select/multi-select-utils'

export interface MultiSelectTagOption {
  label: ReactNode
  textValue?: string
  value: string
}

export interface MultiSelectTagsProps {
  disabled: boolean
  onRemove: (value: string) => void
  options: MultiSelectTagOption[]
  removeLabel: (optionLabel: string) => string
}

export function MultiSelectTags({
  disabled,
  onRemove,
  options,
  removeLabel,
}: MultiSelectTagsProps) {
  return (
    <>
      {options.map((option) => (
        <span className={styles.tag} key={option.value}>
          <span className={styles.tagLabel}>{option.label}</span>
          <button
            aria-label={removeLabel(textOf(option))}
            className={styles.tagRemove}
            disabled={disabled}
            onClick={() => {
              if (!disabled) {
                onRemove(option.value)
              }
            }}
            type="button"
          >
            ×
          </button>
        </span>
      ))}
    </>
  )
}
