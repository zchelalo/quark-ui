import {
  type ButtonHTMLAttributes,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useId,
  useState,
} from 'react'
import styles from '@/components/molecules/accordion/accordion.module.css'
import { cx } from '@/lib/cx'

type AccordionType = 'single' | 'multiple'

interface AccordionContextValue {
  openValues: string[]
  toggle: (value: string) => void
}

interface AccordionItemContextValue {
  contentId: string
  open: boolean
  toggle: () => void
  triggerId: string
}

const AccordionContext = createContext<AccordionContextValue | null>(null)
const AccordionItemContext = createContext<AccordionItemContextValue | null>(
  null,
)

function useAccordionContext(): AccordionContextValue {
  const context = useContext(AccordionContext)
  if (!context) {
    throw new Error(
      'AccordionTrigger y AccordionItem deben estar dentro de Accordion.',
    )
  }
  return context
}

function useAccordionItemContext(): AccordionItemContextValue {
  const context = useContext(AccordionItemContext)
  if (!context) {
    throw new Error(
      'AccordionTrigger y AccordionContent deben estar dentro de AccordionItem.',
    )
  }
  return context
}

function toValues(value: string | string[] | undefined): string[] {
  if (value === undefined || value === '') {
    return []
  }
  return Array.isArray(value) ? value : [value]
}

export interface AccordionProps extends HTMLAttributes<HTMLDivElement> {
  type?: AccordionType
  defaultValue?: string | string[]
  value?: string | string[]
  onValueChange?: (value: string | string[] | undefined) => void
  collapsible?: boolean
}

export function Accordion({
  type = 'single',
  defaultValue,
  value,
  onValueChange,
  collapsible = true,
  className,
  children,
  ...props
}: AccordionProps) {
  const [internalValues, setInternalValues] = useState<string[]>(() =>
    toValues(defaultValue),
  )
  const controlled = value !== undefined
  const openValues = controlled ? toValues(value) : internalValues

  const emit = (nextValues: string[]) => {
    if (!controlled) {
      setInternalValues(nextValues)
    }
    if (type === 'single') {
      onValueChange?.(nextValues[0])
    } else {
      onValueChange?.(nextValues)
    }
  }

  const toggle = (itemValue: string) => {
    const isOpen = openValues.includes(itemValue)

    if (type === 'single') {
      if (isOpen) {
        if (collapsible) emit([])
      } else {
        emit([itemValue])
      }
      return
    }

    emit(
      isOpen
        ? openValues.filter((current) => current !== itemValue)
        : [...openValues, itemValue],
    )
  }

  return (
    <AccordionContext.Provider value={{ openValues, toggle }}>
      <div {...props} className={cx(styles.root, className)}>
        {children}
      </div>
    </AccordionContext.Provider>
  )
}

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  value: string
}

export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(
  function AccordionItem({ value, className, children, ...props }, ref) {
    const accordion = useAccordionContext()
    const id = useId()
    const open = accordion.openValues.includes(value)

    return (
      <AccordionItemContext.Provider
        value={{
          contentId: `${id}-content`,
          open,
          toggle: () => accordion.toggle(value),
          triggerId: `${id}-trigger`,
        }}
      >
        <div
          {...props}
          ref={ref}
          className={cx(styles.item, className)}
          data-state={open ? 'open' : 'closed'}
        >
          {children}
        </div>
      </AccordionItemContext.Provider>
    )
  },
)

export interface AccordionTriggerProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  headingLevel?: 2 | 3 | 4 | 5 | 6
}

export function AccordionTrigger({
  children,
  headingLevel = 3,
  className,
  onClick,
  ...props
}: AccordionTriggerProps) {
  const item = useAccordionItemContext()
  const Heading = `h${headingLevel}` as const

  return (
    <Heading className={styles.heading}>
      <button
        {...props}
        aria-controls={item.contentId}
        aria-expanded={item.open}
        className={cx(styles.trigger, className)}
        id={item.triggerId}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) {
            item.toggle()
          }
        }}
        type="button"
      >
        <span className={styles.triggerLabel}>{children}</span>
        <svg
          aria-hidden="true"
          className={styles.chevron}
          fill="none"
          focusable="false"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </Heading>
  )
}

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

export function AccordionContent({
  children,
  className,
  ...props
}: AccordionContentProps) {
  const item = useAccordionItemContext()

  return (
    <section
      {...props}
      aria-hidden={!item.open}
      aria-labelledby={item.triggerId}
      className={cx(styles.content, className)}
      data-state={item.open ? 'open' : 'closed'}
      id={item.contentId}
      inert={!item.open}
    >
      <div className={styles.contentInner}>{children}</div>
    </section>
  )
}
