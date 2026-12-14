import previewStyles from '@/catalog/component-previews/previews.module.css'
import { Box } from '@/components/atoms/box'
import { Button } from '@/components/atoms/button'
import { Checkbox } from '@/components/atoms/checkbox'
import { FlexBox } from '@/components/atoms/flex-box'
import { IconButton } from '@/components/atoms/icon-button'
import { InputPassword } from '@/components/atoms/input-password'
import { InputText } from '@/components/atoms/input-text'
import { Label } from '@/components/atoms/label'
import { Link } from '@/components/atoms/link'
import { Separator } from '@/components/atoms/separator'
import { Skeleton } from '@/components/atoms/skeleton'
import { Spinner } from '@/components/atoms/spinner'
import { StatusIndicator } from '@/components/atoms/status-indicator'
import { Text } from '@/components/atoms/text'
import { TextArea } from '@/components/atoms/text-area'
import { Title } from '@/components/atoms/title'
import { Tooltip } from '@/components/molecules/tooltip'

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function BoxPreview() {
  return (
    <Box
      className={previewStyles.boxSurface}
      controlSurface="onSurface"
      style={{ padding: 'var(--spacing-4)' }}
    >
      Contenedor semántico con superficie de control.
    </Box>
  )
}

function FlexBoxPreview() {
  return (
    <FlexBox alignItems="center" gap={3} wrap="wrap">
      <Button size="sm" variant="secondary">
        Uno
      </Button>
      <Button size="sm" variant="secondary">
        Dos
      </Button>
      <Button size="sm" variant="secondary">
        Tres
      </Button>
    </FlexBox>
  )
}

function TextPreview() {
  return (
    <div className={previewStyles.stack}>
      <Text>Texto principal para cuerpo y formularios.</Text>
      <Text className={previewStyles.full} typographySize="small">
        Texto secundario para ayudas y metadatos.
      </Text>
    </div>
  )
}

function TitlePreview() {
  return (
    <Title variant="h5" typographySize="large" typographyWeight="bold">
      Escala tipográfica compartida
    </Title>
  )
}

function LabelPreview() {
  return (
    <div className={previewStyles.stack}>
      <Label htmlFor="preview-label-control">Etiqueta de ejemplo</Label>
      <InputText id="preview-label-control" placeholder="Valor de ejemplo" />
    </div>
  )
}

function LinkPreview() {
  return (
    <Text>
      Consulta <Link href="#ejemplos">los ejemplos interactivos</Link> del
      catálogo.
    </Text>
  )
}

function SeparatorPreview() {
  return (
    <div className={previewStyles.stack}>
      <Text>Bloque superior</Text>
      <Separator spacing="sm" />
      <Text>Bloque inferior</Text>
    </div>
  )
}

function ButtonPreview() {
  return (
    <div className={previewStyles.row}>
      <Button>Guardar</Button>
      <Button appearance="outlined" variant="default">
        Cancelar
      </Button>
      <Button variant="danger">Eliminar</Button>
    </div>
  )
}

function IconButtonPreview() {
  return (
    <Tooltip content="Añade un elemento a la lista.">
      <IconButton
        aria-label="Añadir elemento"
        icon={<PlusIcon />}
        variant="secondary"
      />
    </Tooltip>
  )
}

function InputTextPreview() {
  return (
    <InputText aria-label="Texto de ejemplo" placeholder="Escribe un valor" />
  )
}

function InputPasswordPreview() {
  return (
    <InputPassword aria-label="Clave de ejemplo" defaultValue="secreto123" />
  )
}

function TextAreaPreview() {
  return (
    <TextArea
      aria-label="Comentario de ejemplo"
      placeholder="Escribe un comentario breve…"
      rows={3}
    />
  )
}

function CheckboxPreview() {
  return (
    <FlexBox alignItems="center" gap={2}>
      <Checkbox defaultChecked id="preview-checkbox-control" />
      <Label htmlFor="preview-checkbox-control">Casilla de ejemplo</Label>
    </FlexBox>
  )
}

function SkeletonPreview() {
  return (
    <div className={previewStyles.stack}>
      <Skeleton variant="text" />
      <Skeleton style={{ inlineSize: '72%' }} variant="text" />
      <Skeleton style={{ inlineSize: '45%' }} variant="text" />
    </div>
  )
}

function SpinnerPreview() {
  return (
    <div className={previewStyles.row}>
      <Spinner label="Cargando muestra pequeña" size="sm" />
      <Spinner label="Cargando muestra mediana" size="md" />
      <Spinner label="Cargando muestra grande" size="lg" />
    </div>
  )
}

export function StatusIndicatorShowcase() {
  return (
    <div className={previewStyles.statusShowcase}>
      <div className={previewStyles.row}>
        <StatusIndicator label="Operativo" tone="success" />
        <StatusIndicator label="Degradado" tone="warning" />
        <StatusIndicator label="Error" tone="danger" />
        <StatusIndicator label="Información" tone="info" />
      </div>
      <div className={previewStyles.dotOnlySample}>
        <span className={previewStyles.sampleLabel}>Solo punto</span>
        <StatusIndicator dotOnly label="Estado informativo" tone="info" />
      </div>
    </div>
  )
}

function StatusIndicatorPreview() {
  return <StatusIndicatorShowcase />
}

export const atomPreviews = {
  box: BoxPreview,
  'flex-box': FlexBoxPreview,
  text: TextPreview,
  title: TitlePreview,
  label: LabelPreview,
  link: LinkPreview,
  separator: SeparatorPreview,
  button: ButtonPreview,
  'icon-button': IconButtonPreview,
  'input-text': InputTextPreview,
  'input-password': InputPasswordPreview,
  'text-area': TextAreaPreview,
  checkbox: CheckboxPreview,
  skeleton: SkeletonPreview,
  spinner: SpinnerPreview,
  'status-indicator': StatusIndicatorPreview,
}
