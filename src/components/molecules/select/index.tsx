import {
  forwardRef,
  type KeyboardEvent as ReactKeyboardEvent,
  useImperativeHandle,
} from 'react'
import styles from '@/components/molecules/select/select.module.css'
import { ChevronIcon } from '@/components/molecules/select/select-icons'
import { SelectPanel } from '@/components/molecules/select/select-panel'
import type { SelectProps } from '@/components/molecules/select/types'
import { useSelect } from '@/components/molecules/select/use-select'
import { cx } from '@/lib/cx'
import type { ControlSize } from '@/types/control'

const sizeClasses: Record<ControlSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(
  function Select(props, ref) {
    const {
      emptyLabel = 'Sin resultados',
      errorLabel = 'No se pudieron cargar las opciones.',
      loadingLabel = 'Cargando opciones…',
      retryLabel = 'Reintentar',
      searchLabel = 'Buscar opciones',
      searchPlaceholder = 'Buscar…',
      disabled = false,
      controlSize = 'md',
      className,
      id,
      listClassName,
      name,
      renderListItem,
      triggerClassName,
    } = props

    const select = useSelect(props)
    const {
      activeIndex,
      activeOption,
      activeOptionId,
      choose,
      close,
      currentValue,
      displayLabel,
      filteredOptions,
      floating,
      focusOutside,
      hasSelectedLabel,
      isError,
      isLoading,
      isLoadingMore,
      listId,
      moveActive,
      onListScroll,
      open,
      openPanel,
      optionRefs,
      panelRef,
      portalTarget,
      queryValue,
      remote,
      searchMode,
      searchRef,
      selectedOption,
      setActiveIndex,
      setLocalQuery,
      setOpen,
      triggerRef,
      typeAhead,
    } = select

    useImperativeHandle(ref, () => triggerRef.current as HTMLButtonElement, [
      triggerRef,
    ])

    const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          if (!open) openPanel()
          else moveActive(1)
          return
        case 'ArrowUp':
          event.preventDefault()
          if (!open) openPanel()
          else moveActive(-1)
          return
        case 'Home':
          if (open) {
            event.preventDefault()
            setActiveIndex(0)
          }
          return
        case 'End':
          if (open) {
            event.preventDefault()
            setActiveIndex(filteredOptions.length - 1)
          }
          return
        case 'Enter':
        case ' ':
          event.preventDefault()
          if (!open) openPanel()
          else if (activeOption) choose(activeOption)
          return
        case 'Escape':
          if (open) {
            event.preventDefault()
            event.stopPropagation()
            close(true)
          }
          return
        case 'Tab':
          if (open) {
            setOpen(false)
            setLocalQuery('')
          }
          return
        default:
          if (
            event.key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
          ) {
            event.preventDefault()
            if (searchMode !== 'none') {
              openPanel()
              requestAnimationFrame(() => {
                searchRef.current?.focus()
                if (searchMode === 'local') {
                  setLocalQuery(event.key)
                } else {
                  remote?.onSearchChange(event.key)
                }
              })
              return
            }
            if (!open) openPanel()
            typeAhead(event.key)
          }
      }
    }

    const onSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          moveActive(1)
          return
        case 'ArrowUp':
          event.preventDefault()
          moveActive(-1)
          return
        case 'Home':
          event.preventDefault()
          setActiveIndex(0)
          return
        case 'End':
          event.preventDefault()
          setActiveIndex(filteredOptions.length - 1)
          return
        case 'Enter':
          event.preventDefault()
          if (activeOption) choose(activeOption)
          return
        case 'Escape':
          event.preventDefault()
          event.stopPropagation()
          close(true)
          return
        case 'Tab':
          event.preventDefault()
          close(false)
          focusOutside(event.shiftKey)
          return
        default:
      }
    }

    const onSearchChange = (value: string) => {
      if (searchMode === 'remote') {
        remote?.onSearchChange(value)
      } else {
        setLocalQuery(value)
      }
      setOpen(true)
    }

    return (
      <div className={cx(styles.root, className)}>
        <button
          {...(props['aria-label']
            ? { 'aria-label': props['aria-label'] }
            : {})}
          {...(props['aria-labelledby']
            ? { 'aria-labelledby': props['aria-labelledby'] }
            : {})}
          aria-activedescendant={activeOptionId}
          aria-controls={listId}
          aria-describedby={props['aria-describedby']}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-invalid={props['aria-invalid']}
          className={cx(
            styles.trigger,
            sizeClasses[controlSize],
            open && styles.isOpen,
            disabled && styles.isDisabled,
            triggerClassName,
          )}
          disabled={disabled}
          id={id}
          onClick={() => (open ? close(true) : openPanel())}
          onKeyDown={onTriggerKeyDown}
          ref={triggerRef}
          role="combobox"
          type="button"
        >
          <span
            className={cx(
              styles.value,
              selectedOption === undefined &&
                !hasSelectedLabel &&
                styles.isPlaceholder,
            )}
          >
            {displayLabel}
          </span>
          <span className={styles.chevron}>
            <ChevronIcon />
          </span>
        </button>

        {name ? <input name={name} type="hidden" value={currentValue} /> : null}

        {open && portalTarget ? (
          <SelectPanel
            activeIndex={activeIndex}
            activeOptionId={activeOptionId}
            currentValue={currentValue}
            emptyLabel={emptyLabel}
            errorLabel={errorLabel}
            filteredOptions={filteredOptions}
            hasOptions={props.options.length > 0}
            isError={isError}
            isLoading={isLoading}
            isLoadingMore={isLoadingMore}
            listClassName={listClassName}
            listId={listId}
            loadingLabel={loadingLabel}
            onActiveIndexChange={setActiveIndex}
            onListScroll={onListScroll}
            onRetry={remote?.onRetry}
            onSearchChange={onSearchChange}
            onSearchKeyDown={onSearchKeyDown}
            onSelect={choose}
            optionRefs={optionRefs}
            panelRef={panelRef}
            panelStyle={floating.styles}
            portalTarget={portalTarget}
            queryValue={queryValue}
            renderListItem={renderListItem}
            retryLabel={retryLabel}
            searchLabel={searchLabel}
            searchMode={searchMode}
            searchPlaceholder={searchPlaceholder}
            searchRef={searchRef}
          />
        ) : null}
      </div>
    )
  },
)
