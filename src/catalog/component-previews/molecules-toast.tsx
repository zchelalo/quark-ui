import { useEffect, useState } from 'react'
import previewStyles from '@/catalog/component-previews/previews.module.css'
import { Button } from '@/components/atoms/button'
import { Field } from '@/components/molecules/field'
import { Select } from '@/components/molecules/select'
import {
  Toast,
  type ToastPlacement,
  type ToastVariant,
} from '@/components/molecules/toast'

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

export function ToastPreview() {
  return <ToastShowcase />
}
