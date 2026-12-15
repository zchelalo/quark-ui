import { createContext, useContext } from 'react'

export type TabsOrientation = 'horizontal' | 'vertical'
export type TabsActivationMode = 'automatic' | 'manual'

export interface TabsContextValue {
  activationMode: TabsActivationMode
  baseId: string
  focusedValue: string | undefined
  orientation: TabsOrientation
  selectedValue: string | undefined
  select: (value: string) => void
  setFocusedValue: (value: string) => void
  setTabbableValue: (value: string | undefined) => void
  tabbableValue: string | undefined
}

export const TabsContext = createContext<TabsContextValue | null>(null)

export function useTabsContext(component: string): TabsContextValue {
  const context = useContext(TabsContext)

  if (context === null) {
    throw new Error(`${component} debe usarse dentro de <Tabs>.`)
  }

  return context
}

export function triggerId(baseId: string, value: string): string {
  return `${baseId}-tab-${encodeURIComponent(value)}`
}

export function contentId(baseId: string, value: string): string {
  return `${baseId}-panel-${encodeURIComponent(value)}`
}
