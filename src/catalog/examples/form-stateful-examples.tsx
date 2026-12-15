import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import styles from '@/catalog/catalog.module.css'
import { Button } from '@/components/atoms/button'
import { Checkbox } from '@/components/atoms/checkbox'
import { FlexBox } from '@/components/atoms/flex-box'
import { InputText } from '@/components/atoms/input-text'
import { Text } from '@/components/atoms/text'
import { AutocompleteInput } from '@/components/molecules/autocomplete-input'
import { DatePicker } from '@/components/molecules/date-picker'
import { DateRangePicker } from '@/components/molecules/date-range-picker'
import type { DateRange } from '@/components/molecules/date-range-picker/types'
import { Field } from '@/components/molecules/field'
import { FileInput } from '@/components/molecules/file-input'
import { OtpInput } from '@/components/molecules/otp-input'

interface HookFormValues {
  email: string
  newsletter: boolean
}

export function HookFormExample() {
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    reset,
  } = useForm<HookFormValues>({
    defaultValues: { email: '', newsletter: false },
  })
  const [subscribed, setSubscribed] = useState<string | null>(null)

  return (
    <form
      className={styles.fill}
      noValidate
      onSubmit={handleSubmit((values) => {
        setSubscribed(
          values.newsletter ? `${values.email} · con boletín` : values.email,
        )
        reset()
      })}
    >
      <FlexBox direction="column" alignItems="stretch" gap={4}>
        <Field
          error={errors.email?.message}
          description="Ejemplo con register()."
          id="hook-email"
          label="Correo"
          required
        >
          <InputText
            autoComplete="email"
            error={Boolean(errors.email)}
            placeholder="ada@ejemplo.com"
            type="email"
            {...register('email', {
              required: 'Escribe un correo.',
              pattern: {
                value: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
                message: 'Usa un correo válido.',
              },
            })}
          />
        </Field>

        <Controller
          control={control}
          name="newsletter"
          render={({ field }) => (
            <label className={styles.checkboxRow} htmlFor="newsletter">
              <Checkbox
                checked={field.value}
                id="newsletter"
                name={field.name}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(event.target.checked)}
                ref={field.ref}
              />
              <Text variant="span" typographySize="small">
                Quiero recibir novedades.
              </Text>
            </label>
          )}
        />

        <FlexBox alignItems="center" gap={3} wrap="wrap">
          <Button type="submit">Suscribirme</Button>
          <Text
            aria-live="polite"
            className={styles.inlineStatus}
            role="status"
            typographySize="small"
          >
            {subscribed ? `Suscrito: ${subscribed}.` : 'Sin suscripción.'}
          </Text>
        </FlexBox>
      </FlexBox>
    </form>
  )
}
export function DatePickerExample() {
  const [value, setValue] = useState<Date | null>(null)

  return (
    <div className={styles.fill}>
      <DatePicker
        label="Fecha de entrega"
        onChange={setValue}
        placeholder="Elige una fecha"
      />
      <p aria-live="polite" className={styles.demoStatus}>
        {value
          ? `Fecha elegida: ${value.toLocaleDateString('es-ES')}.`
          : 'Sin fecha elegida.'}
      </p>
    </div>
  )
}
export function FileInputExample() {
  const [files, setFiles] = useState<File[]>([])

  return (
    <div className={styles.fill}>
      <FileInput
        accept=".pdf,.png,.jpg"
        description="PDF, PNG o JPG. Puedes seleccionar varios."
        label="Archivos del proyecto"
        multiple
        onChange={setFiles}
      />
      <p aria-live="polite" className={styles.demoStatus}>
        {files.length > 0
          ? `${files.length} archivo${files.length === 1 ? '' : 's'} seleccionado${files.length === 1 ? '' : 's'}.`
          : 'Sin archivos seleccionados.'}
      </p>
    </div>
  )
}

export function OtpInputExample() {
  const [code, setCode] = useState('')
  const [complete, setComplete] = useState(false)

  return (
    <div className={styles.fill}>
      <OtpInput
        description="Escribe los 6 dígitos enviados a tu correo."
        label="Código de verificación"
        length={6}
        onChange={(value) => {
          setCode(value)
          setComplete(false)
        }}
        onComplete={(value) => {
          setCode(value)
          setComplete(true)
        }}
      />
      <p aria-live="polite" className={styles.demoStatus}>
        {complete
          ? `Código completo: ${code}.`
          : code
            ? `Código parcial: ${code}.`
            : 'Sin código ingresado.'}
      </p>
    </div>
  )
}

export function DateRangePickerExample() {
  const [range, setRange] = useState<DateRange>({ start: null, end: null })

  return (
    <div className={styles.fill}>
      <DateRangePicker
        label="Estancia de ejemplo"
        onChange={setRange}
        placeholder="Elige un rango"
      />
      <p aria-live="polite" className={styles.demoStatus}>
        {range.start && range.end
          ? `Rango elegido: ${range.start.toLocaleDateString('es-ES')} – ${range.end.toLocaleDateString('es-ES')}.`
          : range.start
            ? 'Elige la fecha de fin.'
            : 'Sin rango elegido.'}
      </p>
    </div>
  )
}

export function AutocompleteExample() {
  const [selected, setSelected] = useState<string | null>(null)

  return (
    <div className={styles.fill}>
      <AutocompleteInput
        label="Destino de ejemplo"
        onSelect={(option) => setSelected(option.label)}
        options={[
          { label: 'Bogotá', value: 'bogota' },
          {
            description: 'Antioquia',
            label: 'Medellín',
            value: 'medellin',
          },
          { label: 'Ciudad de México', value: 'cdmx' },
          { label: 'São Paulo', value: 'sao-paulo' },
        ]}
        placeholder="Busca una ciudad"
      />
      <p aria-live="polite" className={styles.demoStatus}>
        {selected ? `Ciudad elegida: ${selected}.` : 'Sin ciudad elegida.'}
      </p>
    </div>
  )
}
