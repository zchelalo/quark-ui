import { useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { Button } from '@/components/atoms/button'
import { FlexBox } from '@/components/atoms/flex-box'
import { Text } from '@/components/atoms/text'
import { Dialog } from '@/components/molecules/dialog'
import { Field } from '@/components/molecules/field'
import { Select } from '@/components/molecules/select'
import type { SelectOption } from '@/components/molecules/select/types'

const projectOptions: SelectOption[] = [
  { value: 'atlas', label: 'Atlas' },
  { value: 'bravo', label: 'Bravo' },
  { value: 'centauro', label: 'Centauro' },
  { value: 'delta', label: 'Delta' },
]

export function DialogExample() {
  const [open, setOpen] = useState(false)
  const [project, setProject] = useState('')

  return (
    <>
      <Button onClick={() => setOpen(true)}>Abrir diálogo</Button>
      <Dialog
        description="El Select vive dentro del host de overlays del diálogo."
        footer={
          <FlexBox alignItems="center" gap={2} justifyContent="end">
            <Button
              appearance="outlined"
              onClick={() => setOpen(false)}
              variant="default"
            >
              Cancelar
            </Button>
            <Button disabled={!project} onClick={() => setOpen(false)}>
              Guardar proyecto
            </Button>
          </FlexBox>
        }
        onClose={() => setOpen(false)}
        open={open}
        title="Configurar proyecto"
      >
        <FlexBox alignItems="stretch" direction="column" gap={4}>
          <Field
            description="Select local dentro del diálogo."
            id="dialog-project"
            label="Proyecto"
          >
            <Select
              listPosition="auto"
              onChange={setProject}
              options={projectOptions}
              placeholder="Elige un proyecto"
              searchBy="label"
              searchMode="local"
              value={project}
            />
          </Field>
          <div className={styles.scrollDemo}>
            <Text typographySize="small">
              Este contenido mantiene el scroll dentro del diálogo. El panel del
              Select se monta en el host del diálogo, no en el body, para
              conservar el tema y el ámbito de foco.
            </Text>
            <Text typographySize="small">
              Escape cierra primero la lista y después el diálogo. Un clic
              dentro del panel no cuenta como clic externo.
            </Text>
            <Text typographySize="small">
              El foco inicial está en el botón de cierre; Shift+Tab no escapa
              del diálogo.
            </Text>
            <Text typographySize="small">
              Contenido sintético para forzar el scroll interno y comprobar el
              posicionamiento flotante.
            </Text>
          </div>
        </FlexBox>
      </Dialog>
    </>
  )
}
