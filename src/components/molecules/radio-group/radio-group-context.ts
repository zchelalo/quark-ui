import { createContext, useContext } from 'react'

export interface RadioGroupContextValue {
  disabled: boolean
  name: string
  select: (value: string) => void
  value: string | undefined
}

export const RadioGroupContext = createContext<RadioGroupContextValue | null>(
  null,
)

export function useRadioGroup(): RadioGroupContextValue {
  const context = useContext(RadioGroupContext)

  if (context === null) {
    throw new Error('RadioGroupItem debe usarse dentro de <RadioGroup>.')
  }

  return context
}
