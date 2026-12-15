import { useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { ComponentExampleCard } from '@/catalog/examples/component-example-card'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import { DialogExample } from '@/catalog/examples/interaction-dialog-example'
import { SelectExamples } from '@/catalog/examples/interaction-select-examples'
import { publishedInstallCommand } from '@/catalog/published-items'
import { Button } from '@/components/atoms/button'
import { FlexBox } from '@/components/atoms/flex-box'
import { Separator } from '@/components/atoms/separator'
import { Text } from '@/components/atoms/text'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/molecules/accordion'
import { ActionMenu } from '@/components/molecules/action-menu'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import { Popover } from '@/components/molecules/popover'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/molecules/tabs'

const tabsInstallCommand = publishedInstallCommand('tabs')

function ActionMenuExample() {
  const [selected, setSelected] = useState<string | null>(null)

  return (
    <div className={styles.fill}>
      <ActionMenu
        items={[
          {
            description: 'Abre el editor del proyecto.',
            label: 'Editar',
            onSelect: () => setSelected('Editar'),
          },
          {
            description: 'Crea una copia con otro nombre.',
            label: 'Duplicar',
            onSelect: () => setSelected('Duplicar'),
          },
          {
            disabled: true,
            label: 'Archivar',
            onSelect: () => setSelected('Archivar'),
          },
          {
            danger: true,
            description: 'Esta acción no se puede deshacer.',
            label: 'Eliminar',
            onSelect: () => setSelected('Eliminar'),
          },
        ]}
        label="Acciones del proyecto demo"
      >
        <Button appearance="outlined" variant="default">
          Acciones del proyecto
        </Button>
      </ActionMenu>
      <p aria-live="polite" className={styles.demoStatus}>
        {selected ? `Acción elegida: ${selected}.` : 'Sin acción elegida.'}
      </p>
    </div>
  )
}

export function InteractionExamplesSection() {
  return (
    <section className={styles.section} id="interacciones">
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Moléculas · Interacciones</p>
        <h2 className={styles.sectionTitle}>
          Select, diálogo, acordeón, tabs, popover y menú
        </h2>
        <p className={styles.sectionLede}>
          Un solo Select para selección simple, búsqueda local y búsqueda
          remota. Diálogo, acordeón, tabs, popover y ActionMenu conservan foco,
          teclado y movimiento reducido.
        </p>
      </div>

      <div className={styles.demoGrid}>
        <Card
          id="ejemplo-select"
          header={
            <ExampleCardHeader
              hint="none, local y remote"
              meta={<Badge variant="primary">Combobox</Badge>}
              title="Select"
            />
          }
        >
          <SelectExamples />
        </Card>

        <Card
          id="ejemplo-dialog"
          header={
            <ExampleCardHeader
              hint="Host de overlays y scroll interno"
              meta={<Badge variant="secondary">Dialog</Badge>}
              title="Diálogo con capas"
            />
          }
        >
          <div className={styles.fill}>
            <Text typographySize="small">
              El diálogo usa el elemento nativo, bloquea el scroll del documento
              y devuelve el foco al cerrar. El Select se monta dentro de su host
              para seguir en el ámbito correcto.
            </Text>
            <Separator spacing="sm" />
            <DialogExample />
          </div>
        </Card>

        <Card
          id="ejemplo-accordion"
          header={
            <ExampleCardHeader
              hint="Múltiple, con relaciones ARIA"
              meta={<Badge variant="default">Accordion</Badge>}
              title="Acordeón"
            />
          }
        >
          <div className={styles.fill}>
            <Accordion defaultValue={['components']} type="multiple">
              <AccordionItem value="components">
                <AccordionTrigger>¿Qué se copia al instalar?</AccordionTrigger>
                <AccordionContent>
                  <Text typographySize="small">
                    Solo TSX, CSS Modules y los helpers compartidos que necesita
                    cada pieza. El CLI deduplica archivos y bloquea la operación
                    si encuentra una colisión.
                  </Text>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="themes">
                <AccordionTrigger>
                  ¿Los temas son obligatorios?
                </AccordionTrigger>
                <AccordionContent>
                  <Text typographySize="small">
                    No. La base neutra funciona sola. Los temas clínico y
                    editorial se instalan por separado y se importan después de
                    los tokens.
                  </Text>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="updates">
                <AccordionTrigger>¿Puedo editar los archivos?</AccordionTrigger>
                <AccordionContent>
                  <Text typographySize="small">
                    Sí. Cada copia es tuya. Una reinstalación detecta el cambio
                    y se detiene en lugar de sobrescribirla.
                  </Text>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </Card>

        <Card
          id="ejemplo-tabs"
          header={
            <ExampleCardHeader
              hint="Flechas, Home, End y activación manual"
              meta={<Badge variant="success">Tabs</Badge>}
              title="Tabs"
            />
          }
        >
          <div className={styles.fill}>
            <Tabs defaultValue="preview">
              <TabsList aria-label="Contenido del componente Tabs">
                <TabsTrigger value="preview">Vista previa</TabsTrigger>
                <TabsTrigger value="code">Código</TabsTrigger>
                <TabsTrigger disabled value="notes">
                  Notas
                </TabsTrigger>
              </TabsList>
              <TabsContent value="preview">
                <FlexBox alignItems="start" direction="column" gap={3}>
                  <Text typographySize="small">
                    La vista previa conserva su contenido al cambiar de pestaña.
                    El panel inactivo queda montado y oculto.
                  </Text>
                  <Button size="sm" variant="secondary">
                    Ver más
                  </Button>
                </FlexBox>
              </TabsContent>
              <TabsContent value="code">
                {tabsInstallCommand ? (
                  <pre className={styles.commands}>
                    <code>{tabsInstallCommand}</code>
                  </pre>
                ) : (
                  <Text typographySize="small">Aún no disponible en npm.</Text>
                )}
              </TabsContent>
              <TabsContent value="notes">
                <Text typographySize="small">
                  Las pestañas deshabilitadas se saltan con el teclado.
                </Text>
              </TabsContent>
            </Tabs>
          </div>
        </Card>

        <Card
          id="ejemplo-popover"
          header={
            <ExampleCardHeader
              hint="Foco inicial, Escape y clic externo"
              meta={<Badge variant="warning">Popover</Badge>}
              title="Popover"
            />
          }
        >
          <div className={styles.demoColumn}>
            <Text typographySize="small">
              El contenido se monta en el host de overlays, recibe el foco al
              abrir y devuelve el foco al disparador al cerrar con Escape.
            </Text>
            <Popover
              content={
                <FlexBox direction="column" gap={2}>
                  <Text typographySize="small">
                    El popover no es modal: el resto de la página sigue
                    disponible.
                  </Text>
                  <Button size="sm" variant="secondary">
                    Aplicar
                  </Button>
                </FlexBox>
              }
              label="Acciones del proyecto"
            >
              <Button appearance="outlined" variant="default">
                Abrir popover
              </Button>
            </Popover>
          </div>
        </Card>

        <Card
          id="ejemplo-action-menu"
          header={
            <ExampleCardHeader
              hint="Flechas, acciones deshabilitadas y peligro"
              meta={<Badge variant="danger">Menú</Badge>}
              title="ActionMenu"
            />
          }
        >
          <ActionMenuExample />
        </Card>

        <ComponentExampleCard
          hint="Botón compacto solo con icono y nombre accesible."
          name="icon-button"
          title="IconButton"
        />
        <ComponentExampleCard
          hint="Descripción contextual para un disparador existente."
          name="tooltip"
          title="Tooltip"
        />
      </div>
    </section>
  )
}
