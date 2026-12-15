import {
  forwardRef,
  type KeyboardEvent as ReactKeyboardEvent,
  useImperativeHandle,
} from 'react'
import styles from '@/components/molecules/select/select.module.css'
import { SelectPanel } from '@/components/molecules/select/select-panel'
import { SelectTrigger } from '@/components/molecules/select/select-trigger'
import { findEnabledOptionIndex } from '@/components/molecules/select/select-utils'
import type { SelectProps } from '@/components/molecules/select/types'
import { useSelect } from '@/components/molecules/select/use-select'
import { cx } from '@/lib/cx'
import { findRetryButton } from '@/lib/focus-navigation'

export const Select = forwardRef<HTMLButtonElement, SelectProps>(
  function Select(props, ref) {
    const {
      emptyLabel = 'Sin resultados',
      errorLabel = 'No se pudieron cargar las opciones.',
      loadingLabel = 'Cargando opciones…',
      retryLabel = 'Reintentar',
      searchLabel = 'Buscar opciones',
      searchPlaceholder = 'Buscar…',
      listLabel = 'Opciones',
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
      retryRemote,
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
            setActiveIndex(findEnabledOptionIndex(filteredOptions, false))
          }
          return
        case 'End':
          if (open) {
            event.preventDefault()
            setActiveIndex(findEnabledOptionIndex(filteredOptions, true))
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
            if (!event.shiftKey) {
              const retry = findRetryButton(panelRef.current)
              if (retry) {
                event.preventDefault()
                retry.focus()
                return
              }
            }
            const moved = focusOutside(event.shiftKey)
            if (moved) {
              event.preventDefault()
            }
            close(false)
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
        case 'Enter':
          event.preventDefault()
          if (activeOption) choose(activeOption)
          return
        case 'Escape':
          event.preventDefault()
          event.stopPropagation()
          close(true)
          return
        case 'Tab': {
          if (!event.shiftKey) {
            const retry = findRetryButton(panelRef.current)
            if (retry) {
              event.preventDefault()
              retry.focus()
              return
            }
          }
          const moved = focusOutside(event.shiftKey)
          if (moved) {
            event.preventDefault()
          }
          close(false)
          return
        }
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

    const onRetryKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== 'Tab') {
        return
      }
      if (event.shiftKey) {
        event.preventDefault()
        if (searchMode !== 'none' && searchRef.current) {
          searchRef.current.focus()
        } else {
          triggerRef.current?.focus()
        }
        return
      }
      const moved = focusOutside(false)
      if (moved) {
        event.preventDefault()
      }
      close(false)
    }

    const showList =
      open && !((isError || isLoading) && props.options.length === 0)

    return (
      <div className={cx(styles.root, className)}>
        <SelectTrigger
          activeOptionId={activeOptionId}
          ariaDescribedBy={props['aria-describedby']}
          ariaInvalid={props['aria-invalid']}
          ariaLabel={props['aria-label']}
          ariaLabelledBy={props['aria-labelledby']}
          ariaRequired={props['aria-required']}
          controlSize={controlSize}
          disabled={disabled}
          displayLabel={displayLabel}
          id={id}
          isPlaceholder={selectedOption === undefined && !hasSelectedLabel}
          listId={listId}
          onClick={() => (open ? close(true) : openPanel())}
          onKeyDown={onTriggerKeyDown}
          open={open}
          showList={showList}
          triggerClassName={triggerClassName}
          triggerRef={triggerRef}
        />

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
            listLabelledBy={props['aria-labelledby']}
            listLabel={props['aria-label'] ?? listLabel}
            loadingLabel={loadingLabel}
            onActiveIndexChange={setActiveIndex}
            onListScroll={onListScroll}
            onRetry={remote?.onRetry ? retryRemote : undefined}
            onRetryKeyDown={onRetryKeyDown}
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
