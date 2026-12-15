import type { ReactNode } from 'react'
import type { ControlSize } from '@/types/control'

export type SelectSearchMode = 'none' | 'local' | 'remote'
export type SelectSearchBy = 'label' | 'value' | 'both'
export type SelectListPosition = 'auto' | 'above' | 'below'

export interface SelectOption {
  value: string
  label: ReactNode
  /** Required for search and accessible labels when label is not text. */
  textValue?: string
  disabled?: boolean
  /** Keeps caller-defined options visible in a remote result set. */
  local?: boolean
}

interface SelectBaseProps {
  options: SelectOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  id?: string
  name?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  'aria-required'?: boolean | 'true' | 'false'
  className?: string
  triggerClassName?: string
  listClassName?: string
  placeholder?: string
  selectedLabel?: string
  disabled?: boolean
  controlSize?: ControlSize
  listPosition?: SelectListPosition
  renderListItem?: (
    option: SelectOption,
    state: { active: boolean; selected: boolean },
  ) => ReactNode
  emptyLabel?: string
  loadingLabel?: string
  errorLabel?: string
  retryLabel?: string
  searchPlaceholder?: string
  searchLabel?: string
  listLabel?: string
  portalContainer?: HTMLElement | null
}

interface NoSearchProps {
  searchMode?: 'none'
  searchBy?: never
  searchValue?: never
  onSearchChange?: never
  isLoading?: never
  isError?: never
  onRetry?: never
  hasMore?: never
  isLoadingMore?: never
  onLoadMore?: never
}

interface LocalSearchProps {
  searchMode: 'local'
  searchBy?: SelectSearchBy
  searchValue?: never
  onSearchChange?: never
  isLoading?: never
  isError?: never
  onRetry?: never
  hasMore?: never
  isLoadingMore?: never
  onLoadMore?: never
}

interface RemoteSearchProps {
  searchMode: 'remote'
  searchBy?: never
  searchValue: string
  onSearchChange: (value: string) => void
  isLoading?: boolean
  isError?: boolean
  onRetry?: () => void
  hasMore?: boolean
  isLoadingMore?: boolean
  onLoadMore?: () => void
}

export type SelectProps = SelectBaseProps &
  (NoSearchProps | LocalSearchProps | RemoteSearchProps)
