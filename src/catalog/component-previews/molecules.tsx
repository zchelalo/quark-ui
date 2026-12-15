import { useState } from 'react'
import { ToastPreview } from '@/catalog/component-previews/molecules-toast'
import previewStyles from '@/catalog/component-previews/previews.module.css'
import { FlexBox } from '@/components/atoms/flex-box'
import { InputText } from '@/components/atoms/input-text'
import { Text } from '@/components/atoms/text'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/molecules/accordion'
import { Alert } from '@/components/molecules/alert'
import { AutocompleteInput } from '@/components/molecules/autocomplete-input'
import { Avatar } from '@/components/molecules/avatar'
import { Badge } from '@/components/molecules/badge'
import { Breadcrumbs } from '@/components/molecules/breadcrumbs'
import { Card } from '@/components/molecules/card'
import { DatePicker } from '@/components/molecules/date-picker'
import { DateRangePicker } from '@/components/molecules/date-range-picker'
import { EmptyState } from '@/components/molecules/empty-state'
import { Field } from '@/components/molecules/field'
import { FileInput } from '@/components/molecules/file-input'
import { MultiSelect } from '@/components/molecules/multi-select'
import { OtpInput } from '@/components/molecules/otp-input'
import { RadioGroup, RadioGroupItem } from '@/components/molecules/radio-group'
import { Select } from '@/components/molecules/select'
import { Switch } from '@/components/molecules/switch'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/molecules/tabs'

const statusOptions = [
  { label: 'Activo', value: 'active' },
  { label: 'Pausado', value: 'paused' },
  { label: 'Archivado', value: 'archived' },
]

function BadgePreview() {
  return (
    <div className={previewStyles.row}>
      <Badge variant="success">Ejemplo</Badge>
      <Badge variant="primary">Principal</Badge>
      <Badge variant="warning">Aviso</Badge>
      <Badge variant="danger">Peligro</Badge>
      <Badge variant="secondary">Neutro</Badge>
    </div>
  )
}

function CardPreview() {
  return (
    <Card header={<span>Resumen del proyecto</span>}>
      <Text typographySize="small">
        Superficie con encabezado, contenido y pie opcional.
      </Text>
    </Card>
  )
}

function AvatarPreview() {
  return (
    <div className={previewStyles.row}>
      <Avatar name="María Curie" size="sm" />
      <Avatar name="Rosalind Franklin" size="md" />
      <Avatar name="Ada Byron" size="lg" />
      <Avatar name="Equipo de ejemplo" shape="square" size="lg" />
    </div>
  )
}

function AlertPreview() {
  return (
    <Alert title="Aviso de ejemplo">
      Este mensaje usa la variante informativa de Alert.
    </Alert>
  )
}

function FieldPreview() {
  return (
    <Field
      description="Ayuda contextual para el campo."
      id="preview-field-control"
      label="Campo de ejemplo"
    >
      <InputText placeholder="Escribe aquí" />
    </Field>
  )
}

function RadioGroupPreview() {
  return (
    <RadioGroup defaultValue="basic" label="Plan de ejemplo">
      <RadioGroupItem label="Básico" value="basic" />
      <RadioGroupItem label="Completo" value="full" />
      <RadioGroupItem disabled label="Empresa" value="enterprise" />
    </RadioGroup>
  )
}

function SwitchPreview() {
  return (
    <FlexBox alignItems="stretch" direction="column" gap={3}>
      <Switch
        defaultChecked
        description="Incluye el aviso de ejemplo."
        label="Aviso de ejemplo"
      />
      <Switch
        description="Reduce el espaciado de ejemplo."
        label="Modo de ejemplo"
      />
    </FlexBox>
  )
}

function SelectPreview() {
  const [value, setValue] = useState('active')

  return (
    <Field id="preview-select-control" label="Opción de ejemplo">
      <Select
        onChange={setValue}
        options={statusOptions}
        searchMode="local"
        searchPlaceholder="Buscar estado…"
        value={value}
      />
    </Field>
  )
}

function MultiSelectPreview() {
  return (
    <MultiSelect
      defaultValue={['rojo', 'azul']}
      label="Etiquetas de ejemplo"
      options={[
        { label: 'Rojo', value: 'rojo' },
        { label: 'Azul', value: 'azul' },
        { label: 'Verde', value: 'verde' },
      ]}
      searchMode="local"
    />
  )
}

function AutocompletePreview() {
  return (
    <AutocompleteInput
      label="Ciudad de destino"
      options={[
        { label: 'Bogotá', value: 'bogota' },
        { label: 'Medellín', value: 'medellin' },
        { label: 'Ciudad de México', value: 'cdmx' },
      ]}
      placeholder="Busca un destino"
    />
  )
}

function DatePickerPreview() {
  return <DatePicker label="Fecha de ejemplo" placeholder="Elige una fecha" />
}

function FileInputPreview() {
  return (
    <FileInput
      description="PDF o imagen de ejemplo."
      label="Documento de ejemplo"
    />
  )
}

function OtpInputPreview() {
  return <OtpInput label="Código de ejemplo" description="Ingresa 6 dígitos." />
}

function DateRangePickerPreview() {
  return (
    <DateRangePicker label="Rango de ejemplo" placeholder="Elige un rango" />
  )
}

function BreadcrumbsPreview() {
  return (
    <Breadcrumbs
      label="Ruta de ejemplo"
      items={[
        { href: '#inicio', label: 'Inicio' },
        { href: '#componentes', label: 'Componentes' },
        { label: 'Breadcrumbs' },
      ]}
    />
  )
}

function AccordionPreview() {
  return (
    <Accordion defaultValue="first" type="single">
      <AccordionItem value="first">
        <AccordionTrigger>¿Qué se instala?</AccordionTrigger>
        <AccordionContent>
          <Text typographySize="small">
            TSX, CSS Modules y helpers compartidos.
          </Text>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="second">
        <AccordionTrigger>¿Puedo editarlo?</AccordionTrigger>
        <AccordionContent>
          <Text typographySize="small">Sí, el código copiado es tuyo.</Text>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

function TabsPreview() {
  return (
    <Tabs defaultValue="preview">
      <TabsList aria-label="Pestañas de ejemplo">
        <TabsTrigger value="preview">Pestaña uno</TabsTrigger>
        <TabsTrigger value="notes">Pestaña dos</TabsTrigger>
      </TabsList>
      <TabsContent value="preview">
        <Text typographySize="small">Contenido de la pestaña uno.</Text>
      </TabsContent>
      <TabsContent value="notes">
        <Text typographySize="small">Contenido de la pestaña dos.</Text>
      </TabsContent>
    </Tabs>
  )
}

function EmptyStatePreview() {
  return (
    <EmptyState
      compact
      description="Cuando crees uno aparecerá en este espacio."
      headingLevel="h4"
      title="Sin elementos todavía"
    />
  )
}

export const moleculePreviews = {
  accordion: AccordionPreview,
  alert: AlertPreview,
  'autocomplete-input': AutocompletePreview,
  avatar: AvatarPreview,
  badge: BadgePreview,
  breadcrumbs: BreadcrumbsPreview,
  card: CardPreview,
  'date-picker': DatePickerPreview,
  'date-range-picker': DateRangePickerPreview,
  'empty-state': EmptyStatePreview,
  'file-input': FileInputPreview,
  field: FieldPreview,
  'multi-select': MultiSelectPreview,
  'otp-input': OtpInputPreview,
  'radio-group': RadioGroupPreview,
  select: SelectPreview,
  switch: SwitchPreview,
  tabs: TabsPreview,
  toast: ToastPreview,
}
