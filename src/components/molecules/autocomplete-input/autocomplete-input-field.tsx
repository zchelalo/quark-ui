import type { ChangeEvent, KeyboardEvent, Ref } from 'react'
import styles from '@/components/molecules/autocomplete-input/autocomplete-input.module.css'

export interface AutocompleteInputFieldProps {
  activeDescendant?: string
  ariaControls?: string
  ariaDescribedBy?: string
  ariaInvalid?: boolean | 'true' | 'false'
  ariaRequired?: boolean | 'true' | 'false'
  disabled: boolean
  id?: string
  inputRef: Ref<HTMLInputElement>
  label: string
  name?: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  onFocus: () => void
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
  placeholder?: string
  value: string
}

export function AutocompleteInputField({
  activeDescendant,
  ariaControls,
  ariaDescribedBy,
  ariaInvalid,
  ariaRequired,
  disabled,
  id,
  inputRef,
  label,
  name,
  onChange,
  onFocus,
  onKeyDown,
  placeholder,
  value,
}: AutocompleteInputFieldProps) {
  return (
    <input
      {...(id ? { id } : {})}
      ref={inputRef}
      aria-activedescendant={activeDescendant}
      aria-autocomplete="list"
      aria-controls={ariaControls}
      aria-describedby={ariaDescribedBy}
      aria-expanded={ariaControls !== undefined}
      aria-haspopup="listbox"
      aria-invalid={ariaInvalid}
      aria-label={label}
      aria-required={ariaRequired}
      autoComplete="off"
      className={styles.input}
      disabled={disabled}
      name={name}
      onChange={onChange}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      role="combobox"
      type="text"
      value={value}
    />
  )
}
