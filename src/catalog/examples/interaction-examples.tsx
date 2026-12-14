import { useEffect, useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { ComponentExampleCard } from '@/catalog/examples/component-example-card'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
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
import { Dialog } from '@/components/molecules/dialog'
import { Field } from '@/components/molecules/field'
import { Popover } from '@/components/molecules/popover'
import { Select } from '@/components/molecules/select'
import type { SelectOption } from '@/components/molecules/select/types'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/molecules/tabs'

const tabsInstallCommand = publishedInstallCommand('tabs')

const statusOptions: SelectOption[] = [
  { value: 'active', label: 'Activo' },
  { value: 'paused', label: 'Pausado' },
  { value: 'archived', label: 'Archivado' },
]

const projectOptions: SelectOption[] = [
  { value: 'atlas', label: 'Atlas' },
  { value: 'bravo', label: 'Bravo' },
  { value: 'centauro', label: 'Centauro' },
  { value: 'delta', label: 'Delta' },
]

const cityOptions: SelectOption[] = [
  { value: 'bogota', label: 'Bogotá' },
  { value: 'medellin', label: 'Medellín' },
  { value: 'cdmx', label: 'Ciudad de México' },
  { value: 'sao-paulo', label: 'São Paulo' },
  { value: 'buenos-aires', label: 'Buenos Aires' },
  {
    value: 'long',
    label:
      'Una ciudad con un nombre deliberadamente largo que ocupa varias líneas dentro del panel de opciones',
  },
  {
    value: 'unbroken',
    label:
      'Ciudad-sin-espacios-con-un-identificador-extraordinariamente-largo-para-probar-el-desbordamiento',
  },
]

const people = [
  'Ada Lovelace',
  'Grace Hopper',
  'Alan Turing',
  'Katherine Johnson',
  'Edsger Dijkstra',
  'Margaret Hamilton',
  'Linus Torvalds',
  'Barbara Liskov',
  'Donald Knuth',
  'Radia Perlman',
  'Tim Berners-Lee',
  'Frances Allen',
]

function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function RemotePeopleSelect() {
  const [query, setQuery] = useState('')
  const [value, setValue] = useState('')
  const [selectedLabel, setSelectedLabel] = useState('')
  const [page, setPage] = useState(0)
  const [options, setOptions] = useState<SelectOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isError, setIsError] = useState(false)

  const normalizedQuery = normalizeSearch(query)
  const matchingPeople = people.filter((name) =>
    normalizeSearch(name).includes(normalizedQuery),
  )

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setIsError(false)
    setOptions([])
    setPage(0)

    const timer = setTimeout(() => {
      if (cancelled) return
      if (normalizedQuery === 'error') {
        setIsError(true)
        setIsLoading(false)
        return
      }
      const matches = people.filter((name) =>
        normalizeSearch(name).includes(normalizedQuery),
      )
      setOptions(
        matches.slice(0, 5).map((name) => ({
          value: name,
          label: name,
          textValue: name,
        })),
      )
      setIsLoading(false)
    }, 350)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [normalizedQuery])

  const loadMore = () => {
    if (isLoading || isLoadingMore || isError) return
    setIsLoadingMore(true)
    const nextPage = page + 1
    window.setTimeout(() => {
      setOptions((current) => [
        ...current,
        ...matchingPeople.slice(nextPage * 5, nextPage * 5 + 5).map((name) => ({
          value: name,
          label: name,
          textValue: name,
        })),
      ])
      setPage(nextPage)
      setIsLoadingMore(false)
    }, 350)
  }

  return (
    <Field
      description="Datos sintéticos. Escribe «error» para probar el reintento."
      id="owner"
      label="Responsable"
    >
      <Select
        emptyLabel="Sin coincidencias"
        hasMore={options.length < matchingPeople.length}
        isError={isError}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        listPosition="auto"
        onChange={(nextValue) => {
          setValue(nextValue)
          const person = people.find((name) => name === nextValue)
          setSelectedLabel(person ?? '')
        }}
        onLoadMore={loadMore}
        onRetry={() => setQuery('')}
        onSearchChange={setQuery}
        options={options}
        searchMode="remote"
        searchPlaceholder="Buscar persona…"
        searchValue={query}
        selectedLabel={selectedLabel}
        value={value}
      />
    </Field>
  )
}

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

function DialogExample() {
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

function SelectExamples() {
  const [statusValue, setStatusValue] = useState('active')
  const [cityValue, setCityValue] = useState('')

  return (
    <FlexBox
      alignItems="stretch"
      className={styles.fill}
      direction="column"
      gap={4}
    >
      <Field
        description="Sin buscador; escribe para saltar a una opción."
        id="status"
        label="Estado"
      >
        <Select
          onChange={setStatusValue}
          options={statusOptions}
          value={statusValue}
        />
      </Field>

      <Field
        description="Filtra en memoria por etiqueta o valor."
        id="city"
        label="Ciudad"
      >
        <Select
          onChange={setCityValue}
          options={cityOptions}
          placeholder="Elige una ciudad"
          searchBy="both"
          searchMode="local"
          searchPlaceholder="Buscar ciudad…"
          value={cityValue}
        />
      </Field>

      <RemotePeopleSelect />
    </FlexBox>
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
