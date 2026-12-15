import { useEffect, useId, useRef, useState } from 'react'
import {
  filterOptions,
  findEnabledOptionIndex,
  findTypeaheadIndex,
} from '@/components/molecules/select/select-utils'
import type {
  SelectOption,
  SelectProps,
  SelectSearchBy,
} from '@/components/molecules/select/types'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { focusOutside } from '@/lib/focus-navigation'
import { usePortalTarget } from '@/lib/use-portal-target'

export function useSelect(props: SelectProps) {
  const {
    options,
    value,
    defaultValue = '',
    onChange,
    placeholder = 'Selecciona una opción',
    selectedLabel,
    disabled = false,
    listPosition = 'auto',
    portalContainer,
  } = props

  const searchMode = props.searchMode ?? 'none'
  const searchBy: SelectSearchBy =
    props.searchMode === 'local' ? (props.searchBy ?? 'both') : 'both'
  const remote = props.searchMode === 'remote' ? props : null
  const localSearch = searchMode === 'local'

  const [open, setOpen] = useState(false)
  const [internalValue, setInternalValue] = useState(defaultValue)
  const [localQuery, setLocalQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const optionRefs = useRef<(HTMLDivElement | null)[]>([])
  const loadMoreLengthRef = useRef(-1)
  const typeaheadRef = useRef<{
    value: string
    timer: ReturnType<typeof setTimeout> | undefined
  }>({ value: '', timer: undefined })

  const listId = useId()
  const controlled = value !== undefined
  const currentValue = controlled ? value : internalValue
  const portalTarget = usePortalTarget(portalContainer)

  const selectedOption = options.find((option) => option.value === currentValue)
  const hasSelectedLabel = Boolean(selectedLabel)
  const displayLabel =
    selectedOption !== undefined
      ? selectedOption.label
      : hasSelectedLabel
        ? selectedLabel
        : placeholder

  const filteredOptions = localSearch
    ? filterOptions(options, localQuery, searchBy)
    : options
  const panelOpen = open && !disabled
  const optionsKey = filteredOptions
    .map((option) => `${option.value}:${option.disabled ? '1' : '0'}`)
    .join('|')
  const activeOption =
    activeIndex >= 0 && activeIndex < filteredOptions.length
      ? filteredOptions[activeIndex]
      : undefined
  const activeOptionId =
    panelOpen && activeOption ? `${listId}-option-${activeIndex}` : undefined
  const queryValue =
    searchMode === 'remote' ? (remote?.searchValue ?? '') : localQuery
  const isLoading = remote?.isLoading ?? false
  const isError = remote?.isError ?? false
  const isLoadingMore = remote?.isLoadingMore ?? false
  const hasMore = remote?.hasMore ?? false

  const floating = useFloatingPanel({
    open: panelOpen,
    triggerRef,
    panelRef,
    position: listPosition,
    matchTriggerWidth: true,
  })

  useEffect(() => {
    if (disabled && open) {
      setOpen(false)
      setLocalQuery('')
    }
  }, [disabled, open])

  // optionsKey captures reordering after local/remote filtering.
  // biome-ignore lint/correctness/useExhaustiveDependencies: optionsKey tracks reordering.
  useEffect(() => {
    if (!panelOpen) {
      setActiveIndex(-1)
      return
    }
    setActiveIndex(() => {
      const selected = filteredOptions.findIndex(
        (option) => option.value === currentValue && !option.disabled,
      )
      if (selected >= 0) {
        return selected
      }
      return findEnabledOptionIndex(filteredOptions, false)
    })
  }, [panelOpen, optionsKey, currentValue])

  useEffect(() => {
    if (!panelOpen || searchMode === 'none') {
      return
    }
    const frame = requestAnimationFrame(() => searchRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [panelOpen, searchMode])

  useEffect(() => {
    if (!panelOpen || activeIndex < 0) {
      return
    }
    optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, panelOpen])

  useEffect(() => {
    if (!panelOpen) {
      return
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return
      }
      setOpen(false)
      setLocalQuery('')
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () =>
      document.removeEventListener('pointerdown', onPointerDown, true)
  }, [panelOpen])

  useEffect(() => {
    return () => {
      if (typeaheadRef.current.timer) {
        clearTimeout(typeaheadRef.current.timer)
      }
    }
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset the lock for a new page set.
  useEffect(() => {
    loadMoreLengthRef.current = -1
  }, [queryValue, options.length])

  const close = (focusTrigger: boolean) => {
    setOpen(false)
    setLocalQuery('')
    if (focusTrigger && !disabled) {
      triggerRef.current?.focus()
    }
  }

  const choose = (option: SelectOption) => {
    if (option.disabled || disabled) {
      return
    }
    if (!controlled) {
      setInternalValue(option.value)
    }
    onChange?.(option.value)
    close(true)
  }

  const moveActive = (direction: 1 | -1) => {
    if (filteredOptions.length === 0) {
      return
    }
    let next = activeIndex
    for (let step = 0; step < filteredOptions.length; step += 1) {
      next =
        (next + direction + filteredOptions.length) % filteredOptions.length
      const option = filteredOptions[next]
      if (option && !option.disabled) {
        setActiveIndex(next)
        return
      }
    }
  }

  const openPanel = () => {
    if (!disabled) {
      setOpen(true)
    }
  }

  const retryRemote = () => {
    if (searchMode !== 'none' && searchRef.current) {
      searchRef.current.focus()
    } else {
      triggerRef.current?.focus()
    }
    remote?.onRetry?.()
  }

  const focusOutsidePanel = (backwards: boolean): boolean =>
    focusOutside(triggerRef.current, panelRef.current, backwards)

  const typeAhead = (character: string) => {
    const state = typeaheadRef.current
    state.value += character
    if (state.timer) clearTimeout(state.timer)
    state.timer = setTimeout(() => {
      state.value = ''
    }, 500)
    const index = findTypeaheadIndex(filteredOptions, activeIndex, state.value)
    if (index >= 0) {
      setActiveIndex(index)
    }
  }

  const onListScroll = (event: React.UIEvent<HTMLDivElement>) => {
    if (!remote || !hasMore || isLoadingMore || isError) {
      return
    }
    const list = event.currentTarget
    const remaining = list.scrollHeight - list.scrollTop - list.clientHeight
    if (remaining <= 24 && loadMoreLengthRef.current !== options.length) {
      loadMoreLengthRef.current = options.length
      remote.onLoadMore?.()
    }
  }

  return {
    activeIndex,
    activeOption,
    activeOptionId,
    choose,
    close,
    currentValue,
    displayLabel,
    filteredOptions,
    floating,
    focusOutside: focusOutsidePanel,
    hasMore,
    hasSelectedLabel,
    isError,
    isLoading,
    isLoadingMore,
    listId,
    localQuery,
    moveActive,
    onListScroll,
    open: panelOpen,
    openPanel,
    optionRefs,
    panelRef,
    portalTarget,
    queryValue,
    remote,
    retryRemote,
    searchBy,
    searchMode,
    searchRef,
    selectedOption,
    setActiveIndex,
    setLocalQuery,
    setOpen,
    triggerRef,
    typeAhead,
  }
}
