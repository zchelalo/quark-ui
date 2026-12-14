import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { DatePickerCalendar } from '@/components/molecules/date-picker/calendar'
import styles from '@/components/molecules/date-picker/date-picker.module.css'
import {
  dateKey,
  formatDate,
  startOfDay,
  startOfMonth,
} from '@/components/molecules/date-picker/date-utils'
import { useFloatingPanel } from '@/hooks/use-floating-panel'
import { cx } from '@/lib/cx'
import { useOverlayLayer } from '@/lib/overlay-layer-context'

export interface DatePickerProps {
  className?: string
  defaultValue?: Date | null
  disabled?: boolean
  dropdowns?: 'both' | 'month' | 'year' | 'none'
  id?: string
  label: string
  locale?: string
  max?: Date
  min?: Date
  name?: string
  onChange?: (date: Date | null) => void
  placeholder?: string
  portalContainer?: HTMLElement | null
  value?: Date | null
}

function clampDate(date: Date, min?: Date, max?: Date): Date {
  const value = startOfDay(date)
  if (min && value.getTime() < startOfDay(min).getTime()) {
    return startOfDay(min)
  }
  if (max && value.getTime() > startOfDay(max).getTime()) {
    return startOfDay(max)
  }
  return value
}

export const DatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(
  function DatePicker(
    {
      className,
      defaultValue = null,
      disabled = false,
      dropdowns = 'both',
      id,
      label,
      locale = 'es-ES',
      max,
      min,
      name,
      onChange,
      placeholder = 'Selecciona una fecha',
      portalContainer,
      value: controlledValue,
    },
    ref,
  ) {
    const [internalValue, setInternalValue] = useState<Date | null>(
      defaultValue,
    )
    const controlled = controlledValue !== undefined
    const selected = controlled ? controlledValue : internalValue
    const [open, setOpen] = useState(false)
    const [viewDate, setViewDate] = useState<Date>(() =>
      startOfMonth(selected ?? clampDate(new Date(), min, max)),
    )
    const [focusedDate, setFocusedDate] = useState<Date>(
      () => selected ?? clampDate(new Date(), min, max),
    )
    const [panelNode, setPanelNode] = useState<HTMLDivElement | null>(null)
    const rootRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const panelId = useId()
    const overlayTarget = useOverlayLayer(portalContainer)
    const portalTarget =
      overlayTarget ?? (typeof document === 'undefined' ? null : document.body)

    const floating = useFloatingPanel({
      open,
      triggerRef,
      panelRef,
      position: 'below',
      maxHeight: 420,
    })

    const close = useCallback((restoreFocus: boolean) => {
      setOpen(false)
      if (restoreFocus) {
        triggerRef.current?.focus()
      }
    }, [])

    useEffect(() => {
      if (!open) {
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
        if (panelRef.current?.querySelector('[role="listbox"]')) {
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
    }, [close, open])

    const openCalendar = () => {
      const initial = clampDate(selected ?? new Date(), min, max)
      setViewDate(startOfMonth(initial))
      setFocusedDate(initial)
      setOpen(true)
    }

    const selectDate = (date: Date) => {
      if (!controlled) {
        setInternalValue(date)
      }
      onChange?.(date)
      close(true)
    }

    const hiddenValue = selected ? dateKey(selected) : ''

    return (
      <>
        <div className={cx(styles.root, className)} ref={rootRef}>
          <button
            {...(id ? { id } : {})}
            ref={(node) => {
              triggerRef.current = node
              if (typeof ref === 'function') {
                ref(node)
              } else if (ref) {
                ref.current = node
              }
            }}
            aria-controls={open ? panelId : undefined}
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-label={`${label}: ${
              selected ? formatDate(selected, locale) : placeholder
            }`}
            className={styles.trigger}
            disabled={disabled}
            onClick={() => (open ? close(false) : openCalendar())}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && open) {
                event.preventDefault()
                close(true)
              } else if (event.key === 'ArrowDown' && !open) {
                event.preventDefault()
                openCalendar()
              }
            }}
            type="button"
          >
            <span className={selected ? styles.value : styles.placeholder}>
              {selected ? formatDate(selected, locale) : placeholder}
            </span>
            <span aria-hidden="true" className={styles.chevron}>
              <svg
                fill="none"
                focusable="false"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <title>Mostrar calendario</title>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </button>
          {name ? (
            <input name={name} type="hidden" value={hiddenValue} />
          ) : null}
        </div>

        {open && portalTarget
          ? createPortal(
              <div
                aria-label={label}
                className={styles.panel}
                data-overlay-open="true"
                id={panelId}
                ref={(node) => {
                  panelRef.current = node
                  setPanelNode(node)
                }}
                role="dialog"
                style={floating.styles}
              >
                <DatePickerCalendar
                  dropdowns={dropdowns}
                  focusReady={floating.ready}
                  focusedDate={focusedDate}
                  locale={locale}
                  max={max}
                  min={min}
                  onChangeView={setViewDate}
                  onFocusedDateChange={setFocusedDate}
                  onSelect={selectDate}
                  panelContainer={panelNode}
                  selected={selected}
                  viewDate={viewDate}
                />
              </div>,
              portalTarget,
            )
          : null}
      </>
    )
  },
)
