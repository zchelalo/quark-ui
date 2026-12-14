import type { ColumnDef } from '@tanstack/react-table'
import { useState } from 'react'
import { Button } from '@/components/atoms/button'
import { Checkbox } from '@/components/atoms/checkbox'
import { FlexBox } from '@/components/atoms/flex-box'
import { InputPassword } from '@/components/atoms/input-password'
import { InputText } from '@/components/atoms/input-text'
import { Text } from '@/components/atoms/text'
import { Badge } from '@/components/molecules/badge'
import { Card } from '@/components/molecules/card'
import { DateRangePicker } from '@/components/molecules/date-range-picker'
import { Field } from '@/components/molecules/field'
import { FileInput } from '@/components/molecules/file-input'
import { OtpInput } from '@/components/molecules/otp-input'
import { Select } from '@/components/molecules/select'
import { DataTable } from '@/components/organisms/data-table'
import { Sidebar } from '@/components/organisms/sidebar'
import { AuthLayout } from '@/components/templates/auth-layout'
import { DashboardLayout } from '@/components/templates/dashboard-layout'

type Theme = 'light' | 'dark'

const projectOptions = [
  { value: 'atlas', label: 'Atlas' },
  { value: 'bravo', label: 'Bravo' },
  { value: 'centauro', label: 'Centauro' },
]

interface TeamRow {
  id: string
  name: string
  role: string
}

const teamRows: TeamRow[] = [
  { id: 'ada', name: 'Ada Lovelace', role: 'Diseño' },
  { id: 'grace', name: 'Grace Hopper', role: 'Frontend' },
]

const teamColumns: ColumnDef<TeamRow, unknown>[] = [
  { accessorKey: 'name', header: 'Nombre' },
  { accessorKey: 'role', header: 'Rol' },
]

const panelNavigation = (
  <>
    <a className="navLink" href="#panel-resumen">
      Resumen
    </a>
    <a className="navLink" href="#panel-equipo">
      Equipo
    </a>
  </>
)

export function App() {
  const [theme, setTheme] = useState<Theme>('light')
  const [name, setName] = useState('Grace Hopper')
  const [password, setPassword] = useState('')
  const [consent, setConsent] = useState(false)
  const [project, setProject] = useState('atlas')
  const [savedName, setSavedName] = useState<string | null>(null)
  const [fileStatus, setFileStatus] = useState('Sin documentos enviados.')

  function toggleTheme() {
    const next: Theme = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    document.documentElement.dataset.theme = next
  }

  return (
    <main className="layout">
      <FlexBox alignItems="center" justifyContent="spaceBetween" wrap="wrap">
        <div>
          <p className="eyebrow">Aplicación consumidora</p>
          <h1 className="title">Componentes locales, app propia</h1>
        </div>
        <FlexBox gap={2}>
          <Button appearance="outlined" variant="default" onClick={toggleTheme}>
            Cambiar tema
          </Button>
          <Button onClick={() => setSavedName(name.trim())}>Guardar</Button>
        </FlexBox>
      </FlexBox>

      <div className="grid">
        <Card
          header={
            <FlexBox
              alignItems="center"
              className="fill"
              justifyContent="spaceBetween"
              wrap="wrap"
            >
              <h2 className="cardTitle">Perfil</h2>
              <Badge variant="success">Activo</Badge>
            </FlexBox>
          }
          footer={<p className="hint">Los archivos viven en src/components.</p>}
          controlSurface="onSurface"
        >
          <form
            className="form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              setSavedName(name.trim())
            }}
          >
            <Field
              description="Campo local del consumidor."
              id="name"
              label="Nombre"
              required
            >
              <InputText
                autoComplete="name"
                name="name"
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </Field>

            <Field id="password" label="Contraseña">
              <InputPassword
                autoComplete="current-password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                value={password}
              />
            </Field>

            <Field
              description="Select local instalado por el CLI."
              id="project"
              label="Proyecto"
            >
              <Select
                onChange={setProject}
                options={projectOptions}
                searchBy="label"
                searchMode="local"
                value={project}
              />
            </Field>

            <label className="checkboxRow" htmlFor="consent">
              <Checkbox
                checked={consent}
                id="consent"
                name="consent"
                onChange={(event) => setConsent(event.target.checked)}
              />
              <Text typographySize="small" variant="span">
                Acepto los términos de la demo.
              </Text>
            </label>

            <Button type="submit">Guardar cambios</Button>
            <Text
              aria-live="polite"
              className="status"
              role="status"
              typographySize="small"
            >
              {savedName ? `Guardado para ${savedName}.` : 'Sin cambios.'}
            </Text>
          </form>
        </Card>

        <Card header={<h2 className="cardTitle">Tema actual</h2>}>
          <FlexBox
            alignItems="stretch"
            className="stack"
            direction="column"
            gap={2}
          >
            <p className="value" data-testid="theme-value">
              {theme}
            </p>
            <p className="hint">
              El tema se resuelve con data-theme y los tokens copiados por init.
            </p>
          </FlexBox>
        </Card>

        <Card header={<h2 className="cardTitle">Equipo</h2>}>
          <div className="fill">
            <DataTable
              columnVisibility={{
                columns: [
                  { id: 'name', label: 'Nombre' },
                  { id: 'role', label: 'Rol' },
                ],
              }}
              columns={teamColumns}
              data={teamRows}
              getRowId={(row) => row.id}
              rowSelection={{ getRowLabel: (row) => row.name }}
              tableLabel="Equipo"
              toolbar={{ search: { label: 'Filtrar equipo' } }}
            />
          </div>
        </Card>

        <Card header={<h2 className="cardTitle">Otros modos de tabla</h2>}>
          <FlexBox
            alignItems="stretch"
            direction="column"
            gap={4}
            className="stack"
          >
            <DataTable
              columns={teamColumns}
              data={teamRows}
              getRowId={(row) => row.id}
              mode="server"
              pageCount={1}
              pagination={{ pageIndex: 0, pageSize: 10 }}
              rowCount={teamRows.length}
              tableLabel="Equipo servidor"
            />
            <DataTable
              columns={teamColumns}
              cursor={{
                hasNext: false,
                hasPrevious: false,
                onNext: () => undefined,
                onPrevious: () => undefined,
              }}
              data={teamRows}
              getRowId={(row) => row.id}
              mode="cursor"
              tableLabel="Equipo cursor"
            />
          </FlexBox>
        </Card>

        <Card header={<h2 className="cardTitle">Verificación</h2>}>
          <FlexBox
            alignItems="stretch"
            className="stack"
            direction="column"
            gap={4}
          >
            <DateRangePicker label="Estancia" placeholder="Elige fechas" />
            <OtpInput label="Código de acceso" length={6} />
            <form
              className="form"
              onSubmit={(event) => {
                event.preventDefault()
                const count = new FormData(event.currentTarget)
                  .getAll('documents')
                  .filter(
                    (value): value is File =>
                      value instanceof File && value.size > 0,
                  ).length
                setFileStatus(`Archivos en FormData: ${count}.`)
              }}
            >
              <FileInput
                description="PDF de ejemplo."
                label="Documentos"
                multiple
                name="documents"
              />
              <Button type="submit">Enviar documentos</Button>
              <Text
                aria-live="polite"
                className="status"
                role="status"
                typographySize="small"
              >
                {fileStatus}
              </Text>
            </form>
          </FlexBox>
        </Card>

        <Card header={<h2 className="cardTitle">Navegación</h2>}>
          <div data-testid="sidebar-demo">
            <Sidebar
              navigation={panelNavigation}
              navigationLabel="Navegación de ejemplo"
            />
          </div>
        </Card>

        <Card
          className="fullSpan"
          header={<h2 className="cardTitle">Plantillas</h2>}
        >
          <FlexBox
            alignItems="stretch"
            className="stack"
            direction="column"
            gap={4}
          >
            <div data-testid="dashboard-demo">
              <DashboardLayout
                as="div"
                fullHeight={false}
                sidebar={{
                  navigation: panelNavigation,
                  navigationLabel: 'Navegación del panel',
                }}
              >
                <Text typographyWeight="medium">Contenido del panel</Text>
              </DashboardLayout>
            </div>
            <div data-testid="auth-demo">
              <AuthLayout
                as="div"
                fullHeight={false}
                intro={<Text typographyWeight="medium">Introducción</Text>}
              >
                <Text>Contenido de acceso</Text>
              </AuthLayout>
            </div>
          </FlexBox>
        </Card>
      </div>
    </main>
  )
}
