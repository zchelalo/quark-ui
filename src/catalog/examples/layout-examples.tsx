import type { ColumnDef } from '@tanstack/react-table'
import { useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { ExampleCardHeader } from '@/catalog/examples/example-card-header'
import layoutStyles from '@/catalog/examples/layout-examples.module.css'
import { Button } from '@/components/atoms/button'
import { InputText } from '@/components/atoms/input-text'
import { Label } from '@/components/atoms/label'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import { DataTable } from '@/components/organisms/data-table'
import { Sidebar } from '@/components/organisms/sidebar'
import { AuthLayout } from '@/components/templates/auth-layout'
import { DashboardLayout } from '@/components/templates/dashboard-layout'
import { cx } from '@/lib/cx'

const sections = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'equipo', label: 'Equipo' },
  { id: 'actividad', label: 'Actividad' },
]

function sectionLabel(id: string): string {
  return sections.find((section) => section.id === id)?.label ?? 'Resumen'
}

function DemoNavigation({
  active,
  onSelect,
  targetHash,
}: {
  active: string
  onSelect: (id: string) => void
  targetHash: string
}) {
  return (
    <ul className={layoutStyles.navList}>
      {sections.map((section) => (
        <li key={section.id}>
          <a
            aria-current={active === section.id ? 'page' : undefined}
            className={cx(
              layoutStyles.navLink,
              active === section.id && layoutStyles.navLinkActive,
            )}
            href={`#${targetHash}`}
            onClick={(event) => {
              event.preventDefault()
              onSelect(section.id)
            }}
          >
            {section.label}
          </a>
        </li>
      ))}
    </ul>
  )
}

function SidebarExample() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('resumen')

  return (
    <div className={layoutStyles.sidebarDemo}>
      <Sidebar
        navigation={
          <DemoNavigation
            active={active}
            onSelect={(id) => {
              setActive(id)
              setOpen(false)
            }}
            targetHash="ejemplo-sidebar"
          />
        }
        navigationLabel="Secciones de la barra de ejemplo"
        onOpenChange={setOpen}
        open={open}
      />
      <p aria-live="polite" className={styles.demoStatus}>
        Sección activa: {sectionLabel(active)}.
      </p>
    </div>
  )
}

interface DashboardPerson {
  city: string
  id: string
  name: string
  role: string
}

const dashboardColumns: ColumnDef<DashboardPerson, unknown>[] = [
  { accessorKey: 'name', header: 'Nombre' },
  { accessorKey: 'role', header: 'Rol' },
  { accessorKey: 'city', header: 'Ciudad' },
]

const dashboardRows: DashboardPerson[] = [
  { city: 'Bogotá', id: '1', name: 'Persona 01', role: 'Diseño' },
  { city: 'Medellín', id: '2', name: 'Persona 02', role: 'Frontend' },
  { city: 'Ciudad de México', id: '3', name: 'Persona 03', role: 'Producto' },
  { city: 'São Paulo', id: '4', name: 'Persona 04', role: 'Datos' },
]

function DashboardLayoutExample() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('resumen')

  return (
    <DashboardLayout
      as="div"
      fullHeight={false}
      sidebar={{
        navigation: (
          <DemoNavigation
            active={active}
            onSelect={(id) => {
              setActive(id)
              setOpen(false)
            }}
            targetHash="ejemplo-dashboard-layout"
          />
        ),
        navigationLabel: 'Secciones del panel de ejemplo',
        onOpenChange: setOpen,
        open,
      }}
    >
      <div className={layoutStyles.dashboardBody}>
        <div>
          <h4 className={layoutStyles.demoTitle}>Resumen del equipo</h4>
          <p className={layoutStyles.demoCopy}>
            Sección activa: {sectionLabel(active)}. La tabla conserva su propio
            scroll horizontal.
          </p>
        </div>
        <DataTable
          columns={dashboardColumns}
          data={dashboardRows}
          getRowId={(row) => row.id}
          pageSizeOptions={[4]}
          tableLabel="Personas del panel"
        />
      </div>
    </DashboardLayout>
  )
}

function AuthLayoutExample() {
  const [submitted, setSubmitted] = useState(false)

  return (
    <AuthLayout
      as="div"
      fullHeight={false}
      intro={
        <div className={layoutStyles.authIntro}>
          <p className={styles.eyebrow}>Cuenta de ejemplo</p>
          <h4 className={layoutStyles.authTitle}>
            Un espacio claro para tu equipo
          </h4>
          <p className={layoutStyles.demoCopy}>
            Organiza personas, roles y actividad desde un solo panel.
          </p>
        </div>
      }
    >
      <form
        className={layoutStyles.authForm}
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(true)
        }}
      >
        <div>
          <h4 className={layoutStyles.demoTitle}>Inicia sesión</h4>
          <p className={layoutStyles.demoCopy}>
            Formulario de ejemplo; no envía datos.
          </p>
        </div>
        <div className={layoutStyles.field}>
          <Label htmlFor="ejemplo-auth-email">Email de ejemplo</Label>
          <InputText
            id="ejemplo-auth-email"
            name="email"
            placeholder="tu@correo.com"
            type="email"
          />
        </div>
        <Button fullWidth type="submit">
          Entrar de ejemplo
        </Button>
        <p aria-live="polite" className={styles.demoStatus}>
          {submitted ? 'Formulario de ejemplo enviado.' : ''}
        </p>
      </form>
    </AuthLayout>
  )
}

export function LayoutExamplesSection() {
  return (
    <section className={styles.section} id="layouts">
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>Organismos y plantillas · Layouts</p>
        <h2 className={styles.sectionTitle}>Navegación y estructura</h2>
        <p className={styles.sectionLede}>
          Sidebar y plantillas con slots de navegación y contenido. Los datos y
          enlaces son ficticios; no incluyen router, sesión ni lógica de
          negocio.
        </p>
      </div>

      <div className={styles.tableDemo}>
        <Card
          id="ejemplo-sidebar"
          header={
            <ExampleCardHeader
              hint="Navegación lateral adaptable y menú móvil en flujo"
              meta={<Badge variant="warning">Navegación</Badge>}
              title="Sidebar"
            />
          }
        >
          <SidebarExample />
        </Card>

        <Card
          id="ejemplo-dashboard-layout"
          header={
            <ExampleCardHeader
              hint="Panel con Sidebar y contenido principal"
              meta={<Badge variant="warning">Plantilla</Badge>}
              title="DashboardLayout"
            />
          }
        >
          <DashboardLayoutExample />
        </Card>

        <Card
          id="ejemplo-auth-layout"
          header={
            <ExampleCardHeader
              hint="Introducción y contenido para acceso"
              meta={<Badge variant="warning">Plantilla</Badge>}
              title="AuthLayout"
            />
          }
        >
          <AuthLayoutExample />
        </Card>
      </div>
    </section>
  )
}
