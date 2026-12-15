import {
  type ChangeEvent,
  forwardRef,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import styles from '@/components/molecules/autocomplete-input/autocomplete-input.module.css'
import { AutocompleteInputField } from '@/components/molecules/autocomplete-input/autocomplete-input-field'
import { createAutocompleteKeyboardHandlers } from '@/components/molecules/autocomplete-input/autocomplete-keyboard'
import { AutocompletePanel } from '@/components/molecules/autocomplete-input/autocomplete-panel'
import { filterAutocompleteOptions } from '@/components/molecules/autocomplete-input/autocomplete-utils'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { useComposedRef } from '@/lib/compose-refs'
import { cx } from '@/lib/cx'
import { usePortalTarget } from '@/lib/use-portal-target'

export interface AutocompleteOption {
  description?: ReactNode
  label: string
  value: string
}

export interface AutocompleteInputProps {
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  'aria-required'?: boolean | 'true' | 'false'
  className?: string
  defaultValue?: string
  disabled?: boolean
  emptyMessage?: string
  errorMessage?: string
  id?: string
  isLoading?: boolean
  label: string
  loadingLabel?: string
  mode?: 'local' | 'remote'
  name?: string
  onRetry?: () => void
  onSelect?: (option: AutocompleteOption) => void
  onValueChange?: (value: string) => void
  options: AutocompleteOption[]
  placeholder?: string
  portalContainer?: HTMLElement | null
  retryLabel?: string
  value?: string
}

export const AutocompleteInput = forwardRef<
  HTMLInputElement,
  AutocompleteInputProps
>(function AutocompleteInput(
  {
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    className,
    defaultValue = '',
    disabled = false,
    emptyMessage = 'Sin resultados.',
    errorMessage,
    id,
    isLoading = false,
    label,
    loadingLabel = 'Cargando opciones…',
    mode = 'local',
    name,
    onRetry,
    onSelect,
    onValueChange,
    options,
    placeholder,
    portalContainer,
    retryLabel = 'Reintentar',
    value: controlledValue,
  },
  ref,
) {
  const [internalValue, setInternalValue] = useState(defaultValue)
  const controlled = controlledValue !== undefined
  const value = controlled ? controlledValue : internalValue
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputNodeRef = useComposedRef(inputRef, ref)
  const listId = useId()
  const portalTarget = usePortalTarget(portalContainer)
  const panelOpen = open && !disabled
  const showListbox = !isLoading && !errorMessage

  const filtered = filterAutocompleteOptions(options, value, mode)
  const activeOption =
    activeIndex >= 0 && activeIndex < filtered.length
      ? filtered[activeIndex]
      : undefined

  const floating = useFloatingPanel({
    open: panelOpen,
    triggerRef: inputRef,
    panelRef,
    position: 'below',
    maxHeight: 300,
    matchTriggerWidth: true,
  })

  const setValue = (next: string) => {
    if (!controlled) {
      setInternalValue(next)
    }
    onValueChange?.(next)
  }

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false)
    setActiveIndex(-1)
    if (restoreFocus) {
      inputRef.current?.focus()
    }
  }, [])

  const handleRetry = useCallback(() => {
    inputRef.current?.focus()
    onRetry?.()
  }, [onRetry])

  useEffect(() => {
    setActiveIndex((current) => {
      if (current < 0) {
        return current
      }
      if (!showListbox || current >= filtered.length) {
        return -1
      }
      return current
    })
  }, [filtered.length, showListbox])

  useEffect(() => {
    if (disabled && open) {
      setOpen(false)
      setActiveIndex(-1)
    }
  }, [disabled, open])

  useEffect(() => {
    if (!panelOpen) {
      return
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) {
        return
      }
      if (
        rootRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return
      }
      close(false)
    }

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [close, panelOpen])

  const selectOption = (option: AutocompleteOption) => {
    setValue(option.label)
    onSelect?.(option)
    close(true)
  }

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value)
    setOpen(true)
    setActiveIndex(-1)
  }

  const { onInputKeyDown, onRetryKeyDown } = createAutocompleteKeyboardHandlers(
    {
      activeOption,
      close,
      filtered,
      inputRef,
      panelOpen,
      panelRef,
      selectOption,
      setActiveIndex,
      setOpen,
      showListbox,
    },
  )

  return (
    <div className={cx(styles.root, className)} ref={rootRef}>
      <AutocompleteInputField
        activeDescendant={
          panelOpen && showListbox && activeOption
            ? `${listId}-option-${activeIndex}`
            : undefined
        }
        ariaControls={panelOpen && showListbox ? listId : undefined}
        ariaDescribedBy={ariaDescribedBy}
        ariaInvalid={ariaInvalid}
        ariaRequired={ariaRequired}
        disabled={disabled}
        id={id}
        inputRef={inputNodeRef}
        label={label}
        name={name}
        onChange={onInputChange}
        onFocus={() => setOpen(true)}
        onKeyDown={onInputKeyDown}
        placeholder={placeholder}
        value={value}
      />

      {panelOpen && portalTarget ? (
        <AutocompletePanel
          activeIndex={activeOption ? activeIndex : -1}
          emptyMessage={emptyMessage}
          errorMessage={errorMessage}
          filtered={filtered}
          isLoading={isLoading}
          label={label}
          listId={listId}
          loadingLabel={loadingLabel}
          onRetry={onRetry ? handleRetry : undefined}
          onRetryKeyDown={onRetryKeyDown}
          onSelect={selectOption}
          panelRef={panelRef}
          panelStyle={floating.styles}
          portalTarget={portalTarget}
          retryLabel={retryLabel}
        />
      ) : null}
    </div>
  )
})
