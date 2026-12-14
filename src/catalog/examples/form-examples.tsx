import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import styles from '@/catalog/catalog.module.css'
import { ComponentExampleCard } from '@/catalog/examples/component-example-card'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import { ProfileFormCard } from '@/catalog/examples/profile-form'
import { Button } from '@/components/atoms/button'
import { Checkbox } from '@/components/atoms/checkbox'
import { FlexBox } from '@/components/atoms/flex-box'
import { InputText } from '@/components/atoms/input-text'
import { Text } from '@/components/atoms/text'
import { AutocompleteInput } from '@/components/molecules/autocomplete-input'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import { DatePicker } from '@/components/molecules/date-picker'
import { DateRangePicker } from '@/components/molecules/date-range-picker'
import type { DateRange } from '@/components/molecules/date-range-picker/types'
import { Field } from '@/components/molecules/field'
import { FileInput } from '@/components/molecules/file-input'
import { MultiSelect } from '@/components/molecules/multi-select'
import { OtpInput } from '@/components/molecules/otp-input'
import { RadioGroup, RadioGroupItem } from '@/components/molecules/radio-group'
import { Switch } from '@/components/molecules/switch'

interface HookFormValues {
  email: string
  newsletter: boolean
}

function HookFormExample() {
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
function DatePickerExample() {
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
function FileInputExample() {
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

function OtpInputExample() {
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

function DateRangePickerExample() {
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

function AutocompleteExample() {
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
export function FormExamplesSection() {
  return (
    <section className={styles.section} id="formularios">
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Moléculas · Forms</p>
        <h2 className={styles.sectionTitle}>Formularios accesibles</h2>
        <p className={styles.sectionLede}>
          Field conecta etiqueta, ayuda, error y control. Los tamaños se
          comparten con Button y la contraseña conserva el valor al cambiar de
          visibilidad.
        </p>
      </div>

      <div className={styles.demoGrid}>
        <ProfileFormCard />

        <Card
          header={
            <ExampleCardHeader
              hint="register + Controller, solo en el sitio"
              meta={<code className={styles.inlineCode}>demo</code>}
              title="React Hook Form"
            />
          }
        >
          <HookFormExample />
        </Card>

        <Card
          id="ejemplo-radio-group"
          header={
            <ExampleCardHeader
              hint="Radios nativos y descripciones"
              meta={<Badge variant="secondary">Elección</Badge>}
              title="RadioGroup"
            />
          }
        >
          <RadioGroup defaultValue="monthly" label="Plan de facturación">
            <RadioGroupItem
              description="Facturación mes a mes."
              label="Mensual"
              value="monthly"
            />
            <RadioGroupItem
              description="Dos meses de regalo."
              label="Anual"
              value="yearly"
            />
            <RadioGroupItem disabled label="Empresa" value="enterprise" />
          </RadioGroup>
        </Card>

        <Card
          id="ejemplo-switch"
          header={
            <ExampleCardHeader
              hint="Estado inmediato y descripción"
              meta={<Badge variant="success">Interruptor</Badge>}
              title="Switch"
            />
          }
        >
          <FlexBox alignItems="stretch" direction="column" gap={4}>
            <Switch
              defaultChecked
              description="Incluye el resumen de la actividad."
              label="Resumen semanal"
            />
            <Switch
              description="Reduce el espaciado del catálogo."
              label="Modo compacto de la demo"
            />
            <Switch disabled label="Avisos deshabilitados" />
          </FlexBox>
        </Card>

        <Card
          id="ejemplo-multi-select"
          header={
            <ExampleCardHeader
              hint="Etiquetas y búsqueda local"
              meta={<Badge variant="primary">Selección múltiple</Badge>}
              title="MultiSelect"
            />
          }
        >
          <MultiSelect
            defaultValue={['design', 'frontend']}
            label="Habilidades"
            options={[
              { label: 'Diseño', value: 'design' },
              { label: 'Frontend', value: 'frontend' },
              {
                disabled: true,
                label: 'Datos (no disponible)',
                value: 'data',
              },
              { label: 'Producto', value: 'product' },
              { label: 'Calidad', value: 'quality' },
            ]}
            placeholder="Elige habilidades"
            searchMode="local"
          />
        </Card>

        <Card
          id="ejemplo-autocomplete-input"
          header={
            <ExampleCardHeader
              hint="Texto libre con sugerencias locales"
              meta={<Badge variant="secondary">Autocompletar</Badge>}
              title="AutocompleteInput"
            />
          }
        >
          <AutocompleteExample />
        </Card>

        <Card
          id="ejemplo-date-range-picker"
          header={
            <ExampleCardHeader
              hint="Inicio, fin, límites y encabezado"
              meta={<Badge variant="warning">Rango</Badge>}
              title="DateRangePicker"
            />
          }
        >
          <DateRangePickerExample />
        </Card>

        <Card
          id="ejemplo-date-picker"
          header={
            <ExampleCardHeader
              hint="Calendario, límites y encabezado"
              meta={<Badge variant="warning">Fecha</Badge>}
              title="DatePicker"
            />
          }
        >
          <DatePickerExample />
        </Card>

        <Card
          id="ejemplo-file-input"
          header={
            <ExampleCardHeader
              hint="Selección de archivos con lista y limpieza"
              meta={<Badge variant="secondary">Archivos</Badge>}
              title="FileInput"
            />
          }
        >
          <FileInputExample />
        </Card>

        <Card
          id="ejemplo-otp-input"
          header={
            <ExampleCardHeader
              hint="Código de un solo uso con autoavance"
              meta={<Badge variant="secondary">Código</Badge>}
              title="OtpInput"
            />
          }
        >
          <OtpInputExample />
        </Card>

        <ComponentExampleCard
          hint="Campo de texto nativo con tamaño de control e iconos."
          name="input-text"
          title="InputText"
        />
        <ComponentExampleCard
          hint="Contraseña con visibilidad alternable sin perder el valor."
          name="input-password"
          title="InputPassword"
        />
        <ComponentExampleCard
          hint="Área de texto con filas y crecimiento controlado."
          name="text-area"
          title="TextArea"
        />
        <ComponentExampleCard
          hint="Casilla nativa con estado de error y foco visible."
          name="checkbox"
          title="Checkbox"
        />
        <ComponentExampleCard
          hint="Etiqueta, ayuda, error y control con IDs estables."
          name="field"
          title="Field"
        />
      </div>
    </section>
  )
}
