import { useEffect, useState } from 'react'
import previewStyles from '@/catalog/component-previews/previews.module.css'
import { Button } from '@/components/atoms/button'
import { FlexBox } from '@/components/atoms/flex-box'
import { InputText } from '@/components/atoms/input-text'
import { Text } from '@/components/atoms/text'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/molecules/accordion'
import { ActionMenu } from '@/components/molecules/action-menu'
import { Alert } from '@/components/molecules/alert'
import { AutocompleteInput } from '@/components/molecules/autocomplete-input'
import { Avatar } from '@/components/molecules/avatar'
import { Badge } from '@/components/molecules/badge'
import { Breadcrumbs } from '@/components/molecules/breadcrumbs'
import { Card } from '@/components/molecules/card'
import { DatePicker } from '@/components/molecules/date-picker'
import { DateRangePicker } from '@/components/molecules/date-range-picker'
import { Dialog } from '@/components/molecules/dialog'
import { EmptyState } from '@/components/molecules/empty-state'
import { Field } from '@/components/molecules/field'
import { FileInput } from '@/components/molecules/file-input'
import { MultiSelect } from '@/components/molecules/multi-select'
import { OtpInput } from '@/components/molecules/otp-input'
import { Popover } from '@/components/molecules/popover'
import { RadioGroup, RadioGroupItem } from '@/components/molecules/radio-group'
import { Select } from '@/components/molecules/select'
import { Switch } from '@/components/molecules/switch'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/molecules/tabs'
import {
  Toast,
  type ToastPlacement,
  type ToastVariant,
} from '@/components/molecules/toast'
import { Tooltip } from '@/components/molecules/tooltip'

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

const toastVariantOptions: { label: string; value: ToastVariant }[] = [
  { label: 'Información', value: 'info' },
  { label: 'Éxito', value: 'success' },
  { label: 'Aviso', value: 'warning' },
  { label: 'Error', value: 'danger' },
]

const desktopPlacementOptions: { label: string; value: ToastPlacement }[] = [
  { label: 'Arriba izquierda', value: 'top-start' },
  { label: 'Arriba derecha', value: 'top-end' },
  { label: 'Abajo izquierda', value: 'bottom-start' },
  { label: 'Abajo derecha', value: 'bottom-end' },
]

const compactPlacementOptions: { label: string; value: ToastPlacement }[] = [
  { label: 'Arriba', value: 'top-start' },
  { label: 'Abajo', value: 'bottom-start' },
]

const toastCopy: Record<ToastVariant, { description: string; title: string }> =
  {
    info: {
      title: 'Información disponible',
      description: 'Hay una novedad en el panel de ejemplo.',
    },
    success: {
      title: 'Cambios guardados',
      description: 'Los cambios del perfil se guardaron.',
    },
    warning: {
      title: 'Revisa los archivos',
      description: 'Hay archivos modificados que requieren atención.',
    },
    danger: {
      title: 'No se pudo guardar',
      description: 'Revisa los campos marcados e inténtalo de nuevo.',
    },
  }

function useCompactToastLayout(): boolean {
  const [compact, setCompact] = useState(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return false
    }
    return window.matchMedia('(max-width: 480px)').matches
  })

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return
    }
    const media = window.matchMedia('(max-width: 480px)')
    const update = () => setCompact(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  return compact
}

export function ToastShowcase() {
  const [open, setOpen] = useState(false)
  const [variant, setVariant] = useState<ToastVariant>('success')
  const [placement, setPlacement] = useState<ToastPlacement>('bottom-end')
  const compact = useCompactToastLayout()
  const placementOptions = compact
    ? compactPlacementOptions
    : desktopPlacementOptions
  const shownPlacement = compact
    ? placement.startsWith('top')
      ? 'top-start'
      : 'bottom-start'
    : placement
  const copy = toastCopy[variant]

  return (
    <div className={previewStyles.stack}>
      <div className={previewStyles.toastControls}>
        <Field id="toast-variant-control" label="Tipo">
          <Select
            controlSize="sm"
            onChange={(value) => setVariant(value as ToastVariant)}
            options={toastVariantOptions}
            value={variant}
          />
        </Field>
        <Field id="toast-placement-control" label="Posición">
          <Select
            controlSize="sm"
            onChange={(value) => setPlacement(value as ToastPlacement)}
            options={placementOptions}
            value={shownPlacement}
          />
        </Field>
      </div>
      <div className={previewStyles.toolbar}>
        <Button onClick={() => setOpen(true)}>Mostrar toast</Button>
      </div>
      <Toast
        action={
          variant === 'success' ? (
            <Button
              onClick={() => setOpen(false)}
              size="sm"
              variant="secondary"
            >
              Deshacer
            </Button>
          ) : undefined
        }
        description={copy.description}
        onOpenChange={setOpen}
        open={open}
        placement={placement}
        title={copy.title}
        variant={variant}
      />
    </div>
  )
}

function ToastPreview() {
  return <ToastShowcase />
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

function TooltipPreview() {
  return (
    <Tooltip content="Descripción contextual del disparador.">
      <Button appearance="outlined" variant="default">
        Pasar el cursor
      </Button>
    </Tooltip>
  )
}

function PopoverPreview() {
  return (
    <Popover
      content={
        <Text typographySize="small">
          El popover no es modal y devuelve el foco al cerrar.
        </Text>
      }
      label="Detalle del popover"
    >
      <Button appearance="outlined" variant="default">
        Mostrar panel de ejemplo
      </Button>
    </Popover>
  )
}

function ActionMenuPreview() {
  return (
    <ActionMenu
      items={[
        { label: 'Editar', onSelect: () => undefined },
        { label: 'Duplicar', onSelect: () => undefined },
        { disabled: true, label: 'Archivar', onSelect: () => undefined },
        {
          danger: true,
          label: 'Eliminar',
          onSelect: () => undefined,
        },
      ]}
      label="Acciones de ejemplo"
    >
      <Button appearance="outlined" variant="default">
        Abrir menú
      </Button>
    </ActionMenu>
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

function DialogPreview() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>Abrir diálogo</Button>
      <Dialog
        description="Contenido de ejemplo dentro del diálogo nativo."
        footer={<Button onClick={() => setOpen(false)}>Cerrar</Button>}
        onClose={() => setOpen(false)}
        open={open}
        title="Detalle del componente"
      >
        <Text typographySize="small">
          El foco queda contenido y Escape cierra la capa superior.
        </Text>
      </Dialog>
    </>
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
  'action-menu': ActionMenuPreview,
  alert: AlertPreview,
  'autocomplete-input': AutocompletePreview,
  avatar: AvatarPreview,
  badge: BadgePreview,
  breadcrumbs: BreadcrumbsPreview,
  card: CardPreview,
  'date-picker': DatePickerPreview,
  'date-range-picker': DateRangePickerPreview,
  dialog: DialogPreview,
  'empty-state': EmptyStatePreview,
  'file-input': FileInputPreview,
  field: FieldPreview,
  'multi-select': MultiSelectPreview,
  'otp-input': OtpInputPreview,
  popover: PopoverPreview,
  'radio-group': RadioGroupPreview,
  select: SelectPreview,
  switch: SwitchPreview,
  tabs: TabsPreview,
  toast: ToastPreview,
  tooltip: TooltipPreview,
}
