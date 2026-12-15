import { useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { StatusIndicatorShowcase } from '@/catalog/component-previews/atoms'
import { ToastShowcase } from '@/catalog/component-previews/molecules-toast'
import { ComponentExampleCard } from '@/catalog/examples/component-example-card'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import { Button } from '@/components/atoms/button'
import { FlexBox } from '@/components/atoms/flex-box'
import { IconButton } from '@/components/atoms/icon-button'
import { Separator } from '@/components/atoms/separator'
import { Skeleton } from '@/components/atoms/skeleton'
import { Spinner } from '@/components/atoms/spinner'
import { Text } from '@/components/atoms/text'
import { Alert } from '@/components/molecules/alert'
import { Avatar } from '@/components/molecules/avatar'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import { EmptyState } from '@/components/molecules/empty-state'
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

function StatesAndFeedback() {
  const [reminder, setReminder] = useState(false)

  return (
    <div className={styles.fill}>
      <FlexBox alignItems="center" gap={2} wrap="wrap">
        <Badge variant="success">Activo</Badge>
        <Badge variant="primary">Nuevo</Badge>
        <Badge variant="danger">Error</Badge>
        <Badge variant="secondary">Borrador</Badge>
      </FlexBox>

      <Separator spacing="sm" />

      <FlexBox alignItems="center" gap={4} wrap="wrap">
        <Spinner label="Cargando ejemplo pequeño" size="sm" />
        <Spinner label="Cargando ejemplo mediano" size="md" />
        <Spinner label="Cargando ejemplo grande" size="lg" />
        <Tooltip content="Añade un recordatorio a la demo.">
          <IconButton
            aria-label="Añadir recordatorio"
            icon={<PlusIcon />}
            onClick={() => setReminder(true)}
          />
        </Tooltip>
        <Text typographySize="small">
          {reminder ? 'Recordatorio añadido.' : 'Sin recordatorios.'}
        </Text>
      </FlexBox>

      <Separator spacing="sm" />

      <div className={styles.skeletonStack}>
        <Skeleton style={{ inlineSize: '80%' }} variant="text" />
        <Skeleton style={{ inlineSize: '100%' }} variant="text" />
        <Skeleton style={{ inlineSize: '60%' }} variant="text" />
      </div>
    </div>
  )
}

export function CompositionExamplesSection() {
  return (
    <section className={styles.section} id="composicion">
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Molécula · Composición</p>
        <h2 className={styles.sectionTitle}>Card y estados</h2>
        <p className={styles.sectionLede}>
          Card compone FlexBox con encabezado, contenido y pie. La acción es un
          control real; los estados combinan texto, forma y movimiento.
        </p>
      </div>

      <div className={styles.demoGrid}>
        <Card
          header={
            <ExampleCardHeader
              hint="Dependencias del consumidor"
              meta={<Badge variant="primary">Fase 2</Badge>}
              title="Resumen de la entrega"
            />
          }
        >
          <div className={styles.fill}>
            <dl className={styles.metrics}>
              <div>
                <dt>React</dt>
                <dd>La versión de tu app</dd>
              </div>
              <div>
                <dt>Dependencias nuevas</dt>
                <dd>Ninguna</dd>
              </div>
              <div>
                <dt>Temas</dt>
                <dd>Base, clínica y editorial</dd>
              </div>
              <div>
                <dt>Formularios</dt>
                <dd>Nativo y React Hook Form</dd>
              </div>
            </dl>
          </div>
        </Card>

        <Card
          header={
            <ExampleCardHeader
              hint="Badges, spinners, tooltip y esqueletos de carga."
              meta={<Badge variant="warning">Demo</Badge>}
              title="Estados y feedback"
            />
          }
        >
          <StatesAndFeedback />
        </Card>

        <Card
          id="ejemplo-status-indicator"
          header={
            <ExampleCardHeader
              hint="Punto de color con etiqueta opcional"
              meta={<Badge variant="default">Estado</Badge>}
              title="StatusIndicator"
            />
          }
        >
          <StatusIndicatorShowcase />
        </Card>

        <ComponentExampleCard
          hint="Superficie con encabezado, contenido y pie opcional."
          name="card"
          title="Card"
        />
        <ComponentExampleCard
          hint="Etiqueta compacta para estados y categorías."
          name="badge"
          title="Badge"
        />
        <ComponentExampleCard
          hint="Bloque decorativo de carga con variantes de forma."
          name="skeleton"
          title="Skeleton"
        />
        <ComponentExampleCard
          hint="Indicador de carga con tamaño y etiqueta accesible."
          name="spinner"
          title="Spinner"
        />

        <Card
          id="ejemplo-alert"
          header={
            <ExampleCardHeader
              hint="Mensajes con icono y cierre opcional"
              meta={<Badge variant="warning">Feedback</Badge>}
              title="Alert"
            />
          }
        >
          <FlexBox alignItems="stretch" direction="column" gap={3}>
            <Alert title="Tema pendiente">
              Importa los tokens base antes que el tema de marca.
            </Alert>
            <Alert title="Instalación completada" variant="success">
              Los archivos se copiaron sin colisiones.
            </Alert>
            <Alert
              actions={<Button size="sm">Revisar conflictos</Button>}
              dismissible
              title="Hay archivos modificados"
              variant="warning"
            >
              La actualización se detuvo para no sobrescribir tus cambios.
            </Alert>
          </FlexBox>
        </Card>

        <Card
          id="ejemplo-toast"
          header={
            <ExampleCardHeader
              hint="Cierre manual y temporizador"
              meta={<Badge variant="primary">Transitorio</Badge>}
              title="Toast"
            />
          }
        >
          <ToastShowcase />
        </Card>

        <Card
          id="ejemplo-avatar"
          header={
            <ExampleCardHeader
              hint="Imagen, iniciales y tamaños"
              meta={<Badge variant="secondary">Identidad</Badge>}
              title="Avatar"
            />
          }
        >
          <FlexBox alignItems="center" gap={3} wrap="wrap">
            <Avatar name="Ada Lovelace" size="sm" />
            <Avatar name="Grace Hopper" size="md" />
            <Avatar name="Katherine Johnson" size="lg" />
            <Avatar name="Equipo de diseño" shape="square" size="lg" />
          </FlexBox>
        </Card>

        <Card
          id="ejemplo-empty-state"
          header={
            <ExampleCardHeader
              hint="Sin datos, con una acción clara"
              meta={<Badge variant="default">Vacío</Badge>}
              title="EmptyState"
            />
          }
        >
          <EmptyState
            action={<Button size="sm">Crear proyecto</Button>}
            description="Cuando crees uno aparecerá aquí con sus archivos y dependencias."
            title="Sin proyectos todavía"
          />
        </Card>
      </div>
    </section>
  )
}
