import { forwardRef } from 'react'
import { InputText, type InputTextProps } from '@/components/atoms/input-text'

export type InputPasswordProps = Omit<
  InputTextProps,
  'isPasswordField' | 'type'
>

export const InputPassword = forwardRef<HTMLInputElement, InputPasswordProps>(
  function InputPassword(props, ref) {
    return <InputText {...props} ref={ref} isPasswordField type="password" />
  },
)
