import {
  type ButtonHTMLAttributes,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import styles from '@/components/molecules/tabs/tabs.module.css'
import {
  contentId,
  type TabsActivationMode,
  TabsContext,
  type TabsOrientation,
  triggerId,
  useTabsContext,
} from '@/components/molecules/tabs/tabs-context'
import {
  getEnabledListTabs,
  getTabbableTabValue,
  observeTabsList,
} from '@/components/molecules/tabs/tabs-utils'
import { useComposedRef } from '@/lib/compose-refs'
import { cx } from '@/lib/cx'

export interface TabsProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  activationMode?: TabsActivationMode
  defaultValue?: string
  onValueChange?: (value: string) => void
  orientation?: TabsOrientation
  value?: string
}

export function Tabs({
  activationMode = 'automatic',
  className,
  children,
  defaultValue,
  onValueChange,
  orientation = 'horizontal',
  value,
  ...props
}: TabsProps) {
  const baseId = useId()
  const [internalValue, setInternalValue] = useState<string | undefined>(
    defaultValue,
  )
  const selectedValue = value ?? internalValue
  const [focusedValue, setFocusedValue] = useState<string | undefined>(
    value ?? defaultValue,
  )
  const [tabbableValue, setTabbableValue] = useState<string | undefined>(
    value ?? defaultValue,
  )

  useEffect(() => {
    if (selectedValue !== undefined) {
      setFocusedValue(selectedValue)
    }
  }, [selectedValue])

  const select = (nextValue: string) => {
    if (nextValue === selectedValue) {
      return
    }

    if (value === undefined) {
      setInternalValue(nextValue)
    }
    setFocusedValue(nextValue)
    onValueChange?.(nextValue)
  }

  return (
    <TabsContext.Provider
      value={{
        activationMode,
        baseId,
        focusedValue,
        orientation,
        selectedValue,
        select,
        setFocusedValue,
        setTabbableValue,
        tabbableValue,
      }}
    >
      <div
        {...props}
        className={cx(styles.root, className)}
        data-orientation={orientation}
      >
        {children}
      </div>
    </TabsContext.Provider>
  )
}

export const TabsList = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(function TabsList({ className, onKeyDown, ...props }, ref) {
  const context = useTabsContext('TabsList')
  const listRef = useRef<HTMLDivElement>(null)
  const listNodeRef = useComposedRef(listRef, ref)

  const updateTabbableValue = useCallback(() => {
    const list = listRef.current
    if (!list) {
      return
    }
    const desired = getTabbableTabValue(
      list,
      context.focusedValue,
      context.selectedValue,
    )

    if (desired !== context.tabbableValue) {
      context.setTabbableValue(desired)
    }
  }, [
    context.focusedValue,
    context.selectedValue,
    context.setTabbableValue,
    context.tabbableValue,
  ])

  useLayoutEffect(() => {
    updateTabbableValue()
  })

  useEffect(() => {
    const list = listRef.current
    if (!list) {
      return
    }
    return observeTabsList(list, updateTabbableValue)
  }, [updateTabbableValue])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) {
      return
    }

    const keys = [
      'ArrowRight',
      'ArrowLeft',
      'ArrowDown',
      'ArrowUp',
      'Home',
      'End',
    ]
    if (!keys.includes(event.key)) {
      return
    }

    const horizontal = context.orientation === 'horizontal'
    const isHorizontalKey =
      event.key === 'ArrowRight' || event.key === 'ArrowLeft'
    const isVerticalKey = event.key === 'ArrowDown' || event.key === 'ArrowUp'

    if ((horizontal && isVerticalKey) || (!horizontal && isHorizontalKey)) {
      return
    }

    const tabs = getEnabledListTabs(event.currentTarget)
    if (tabs.length === 0) {
      return
    }

    event.preventDefault()

    const currentIndex = tabs.indexOf(
      document.activeElement as HTMLButtonElement,
    )
    let nextIndex: number

    if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1
    } else {
      const direction =
        event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1
      const origin = currentIndex === -1 ? 0 : currentIndex
      nextIndex = (origin + direction + tabs.length) % tabs.length
    }

    const nextTab = tabs[nextIndex]
    if (nextTab === undefined) {
      return
    }

    nextTab.focus()
    if (document.activeElement !== nextTab) {
      return
    }
    const value = nextTab.dataset.value
    if (value !== undefined) {
      context.setFocusedValue(value)
      if (context.activationMode === 'automatic') {
        context.select(value)
      }
    }
  }

  return (
    <div
      {...props}
      ref={listNodeRef}
      aria-orientation={context.orientation}
      className={cx(styles.list, className)}
      onKeyDown={handleKeyDown}
      role="tablist"
    />
  )
})

export interface TabsTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  value: string
}

export const TabsTrigger = forwardRef<HTMLButtonElement, TabsTriggerProps>(
  function TabsTrigger(
    {
      className,
      disabled = false,
      onClick,
      onFocus,
      type = 'button',
      value,
      ...props
    },
    ref,
  ) {
    const context = useTabsContext('TabsTrigger')
    const selected = context.selectedValue === value
    const tabbable = !disabled && context.tabbableValue === value

    return (
      <button
        {...props}
        ref={ref}
        aria-controls={contentId(context.baseId, value)}
        aria-selected={selected}
        className={cx(styles.trigger, className)}
        data-value={value}
        disabled={disabled}
        id={triggerId(context.baseId, value)}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) {
            context.select(value)
          }
        }}
        onFocus={(event) => {
          onFocus?.(event)
          context.setFocusedValue(value)
        }}
        role="tab"
        tabIndex={tabbable ? 0 : -1}
        type={type}
      />
    )
  },
)

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string
}

export const TabsContent = forwardRef<HTMLDivElement, TabsContentProps>(
  function TabsContent({ className, value, ...props }, ref) {
    const context = useTabsContext('TabsContent')
    const selected = context.selectedValue === value

    return (
      <div
        {...props}
        ref={ref}
        aria-labelledby={triggerId(context.baseId, value)}
        className={cx(styles.content, className)}
        hidden={!selected}
        id={contentId(context.baseId, value)}
        role="tabpanel"
      />
    )
  },
)
