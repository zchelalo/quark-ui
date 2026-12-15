import { useState } from 'react'
import { Button } from '@/components/atoms/button'
import { Text } from '@/components/atoms/text'
import { ActionMenu } from '@/components/molecules/action-menu'
import { Dialog } from '@/components/molecules/dialog'
import { Popover } from '@/components/molecules/popover'
import { Tooltip } from '@/components/molecules/tooltip'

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

export const overlayPreviews = {
  'action-menu': ActionMenuPreview,
  dialog: DialogPreview,
  popover: PopoverPreview,
  tooltip: TooltipPreview,
}
