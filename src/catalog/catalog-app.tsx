import type { ColumnDef, OnChangeFn, SortingState } from '@tanstack/react-table'
import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import styles from '@/catalog/catalog.module.css'
import { Button, type ButtonSize } from '@/components/atoms/button'
import { Checkbox } from '@/components/atoms/checkbox'
import { FlexBox } from '@/components/atoms/flex-box'
import { IconButton } from '@/components/atoms/icon-button'
import { InputPassword } from '@/components/atoms/input-password'
import { InputText } from '@/components/atoms/input-text'
import { Link } from '@/components/atoms/link'
import { Separator } from '@/components/atoms/separator'
import { Skeleton } from '@/components/atoms/skeleton'
import { Spinner } from '@/components/atoms/spinner'
import { Text } from '@/components/atoms/text'
import { TextArea } from '@/components/atoms/text-area'
import { Title } from '@/components/atoms/title'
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
import { Dialog } from '@/components/molecules/dialog'
import { EmptyState } from '@/components/molecules/empty-state'
import { Field } from '@/components/molecules/field'
import { MultiSelect } from '@/components/molecules/multi-select'
import { Popover } from '@/components/molecules/popover'
import { RadioGroup, RadioGroupItem } from '@/components/molecules/radio-group'
import { Select } from '@/components/molecules/select'
import type { SelectOption } from '@/components/molecules/select/types'
import { Switch } from '@/components/molecules/switch'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/molecules/tabs'
import { Toast } from '@/components/molecules/toast'
import { Tooltip } from '@/components/molecules/tooltip'
import { DataTable } from '@/components/organisms/data-table'
import cliPackage from '../../packages/cli/package.json'
import {
  componentEntries,
  sharedUtilities,
  themeEntries,
} from './component-docs'
import { ComponentIndex } from './component-index'
import { useCatalogNavigation } from './use-catalog-navigation'

type ThemePreference = 'light' | 'dark' | 'system'
type BrandPreference = 'base' | 'clinical' | 'editorial'
type DensityPreference = 'comfortable' | 'compact'

interface ProfileValues {
  name: string
  password: string
  bio: string
  consent: boolean
}

type ProfileErrors = Partial<Record<'name' | 'password' | 'consent', string>>

interface HookFormValues {
  email: string
  newsletter: boolean
}

const THEME_STORAGE_KEY = 'quark-ui:theme'
const BRAND_STORAGE_KEY = 'quark-ui:brand'
const DENSITY_STORAGE_KEY = 'quark-ui:density'

const themeOptions: { label: string; value: ThemePreference }[] = [
  { label: 'Claro', value: 'light' },
  { label: 'Oscuro', value: 'dark' },
  { label: 'Sistema', value: 'system' },
]

const brandOptions: { label: string; value: BrandPreference }[] = [
  { label: 'Base', value: 'base' },
  { label: 'Clínica', value: 'clinical' },
  { label: 'Editorial', value: 'editorial' },
]

const densityOptions: { label: string; value: DensityPreference }[] = [
  { label: 'Cómoda', value: 'comfortable' },
  { label: 'Compacta', value: 'compact' },
]

const filledVariants = [
  { label: 'Primario', variant: 'primary' },
  { label: 'Secundario', variant: 'secondary' },
  { label: 'Neutro', variant: 'default' },
  { label: 'Peligro', variant: 'danger' },
  { label: 'Éxito', variant: 'success' },
  { label: 'Aviso', variant: 'warning' },
  { label: 'Fantasma', variant: 'ghost' },
] as const

const sizes: ButtonSize[] = ['sm', 'md', 'lg']

const statusOptions: SelectOption[] = [
  { value: 'active', label: 'Activo' },
  { value: 'paused', label: 'Pausado' },
  { value: 'archived', label: 'Archivado' },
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

const projectOptions: SelectOption[] = [
  { value: 'atlas', label: 'Atlas' },
  { value: 'bravo', label: 'Bravo' },
  { value: 'centauro', label: 'Centauro' },
  { value: 'delta', label: 'Delta' },
]

interface PersonRow {
  id: string
  name: string
  role: string
  city: string
}

const roles = ['Diseño', 'Frontend', 'Datos', 'Producto', 'Calidad']
const cities = ['Bogotá', 'Medellín', 'Ciudad de México', 'São Paulo']

const clientPeople: PersonRow[] = Array.from({ length: 23 }, (_, index) => ({
  id: `client-${index + 1}`,
  name: `Persona ${String(index + 1).padStart(2, '0')}`,
  role: roles[index % roles.length] ?? 'Producto',
  city: cities[index % cities.length] ?? 'Bogotá',
}))

const serverPeople: PersonRow[] = Array.from({ length: 45 }, (_, index) => ({
  id: `server-${index + 1}`,
  name: `Registro ${String(index + 1).padStart(2, '0')}`,
  role: roles[index % roles.length] ?? 'Producto',
  city: cities[index % cities.length] ?? 'Bogotá',
}))

const cursorPeople: PersonRow[] = Array.from({ length: 15 }, (_, index) => ({
  id: `cursor-${index + 1}`,
  name: `Cursor ${String(index + 1).padStart(2, '0')}`,
  role: roles[index % roles.length] ?? 'Producto',
  city: cities[index % cities.length] ?? 'Bogotá',
}))

const personColumns: ColumnDef<PersonRow, unknown>[] = [
  { accessorKey: 'name', header: 'Nombre' },
  { accessorKey: 'role', header: 'Rol' },
  { accessorKey: 'city', header: 'Ciudad' },
]

const cursorColumns: ColumnDef<PersonRow, unknown>[] = [
  { accessorKey: 'name', enableSorting: false, header: 'Nombre' },
  { accessorKey: 'role', enableSorting: false, header: 'Rol' },
  { accessorKey: 'city', enableSorting: false, header: 'Ciudad' },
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
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function readStoredTheme(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored
    }
  } catch {
    // Storage can be unavailable in private or embedded contexts.
  }
  return 'system'
}

function readStoredBrand(): BrandPreference {
  try {
    const stored = window.localStorage.getItem(BRAND_STORAGE_KEY)
    if (stored === 'base' || stored === 'clinical' || stored === 'editorial') {
      return stored
    }
  } catch {
    // Brand persistence is a progressive enhancement.
  }
  return 'base'
}

function readStoredDensity(): DensityPreference {
  try {
    const stored = window.localStorage.getItem(DENSITY_STORAGE_KEY)
    if (stored === 'comfortable' || stored === 'compact') {
      return stored
    }
  } catch {
    // Density persistence is a progressive enhancement.
  }
  return 'comfortable'
}

function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference !== 'system') {
    return preference
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function UserIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  )
}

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

function HookFormExample() {
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    reset,
  } = useForm<HookFormValues>({
    defaultValues: { email: '', newsletter: false },
  })
  const [subscribed, setSubscribed] = useState<string | null>(null)

  return (
    <form
      className={styles.fill}
      noValidate
      onSubmit={handleSubmit((values) => {
        setSubscribed(
          values.newsletter ? `${values.email} · con boletín` : values.email,
        )
        reset()
      })}
    >
      <FlexBox direction="column" alignItems="stretch" gap={4}>
        <Field
          error={errors.email?.message}
          description="Ejemplo con register()."
          id="hook-email"
          label="Correo"
          required
        >
          <InputText
            autoComplete="email"
            error={Boolean(errors.email)}
            placeholder="ada@ejemplo.com"
            type="email"
            {...register('email', {
              required: 'Escribe un correo.',
              pattern: {
                value: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
                message: 'Usa un correo válido.',
              },
            })}
          />
        </Field>

        <Controller
          control={control}
          name="newsletter"
          render={({ field }) => (
            <label className={styles.checkboxRow} htmlFor="newsletter">
              <Checkbox
                checked={field.value}
                id="newsletter"
                name={field.name}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(event.target.checked)}
                ref={field.ref}
              />
              <Text variant="span" typographySize="small">
                Quiero recibir novedades.
              </Text>
            </label>
          )}
        />

        <FlexBox alignItems="center" gap={3} wrap="wrap">
          <Button type="submit">Suscribirme</Button>
          <Text
            aria-live="polite"
            className={styles.inlineStatus}
            role="status"
            typographySize="small"
          >
            {subscribed ? `Suscrito: ${subscribed}.` : 'Sin suscripción.'}
          </Text>
        </FlexBox>
      </FlexBox>
    </form>
  )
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
      <p aria-live="polite" className={styles.inlineStatus}>
        {selected ? `Acción elegida: ${selected}.` : 'Sin acción elegida.'}
      </p>
    </div>
  )
}

function DatePickerExample() {
  const [value, setValue] = useState<Date | null>(null)

  return (
    <div className={styles.fill}>
      <DatePicker
        label="Fecha de entrega"
        onChange={setValue}
        placeholder="Elige una fecha"
      />
      <p aria-live="polite" className={styles.inlineStatus}>
        {value
          ? `Fecha elegida: ${value.toLocaleDateString('es-ES')}.`
          : 'Sin fecha elegida.'}
      </p>
    </div>
  )
}

function AutocompleteExample() {
  const [selected, setSelected] = useState<string | null>(null)

  return (
    <div className={styles.fill}>
      <AutocompleteInput
        label="Destino de ejemplo"
        onSelect={(option) => setSelected(option.label)}
        options={[
          { label: 'Bogotá', value: 'bogota' },
          {
            description: 'Antioquia',
            label: 'Medellín',
            value: 'medellin',
          },
          { label: 'Ciudad de México', value: 'cdmx' },
          { label: 'São Paulo', value: 'sao-paulo' },
        ]}
        placeholder="Busca una ciudad"
      />
      <p aria-live="polite" className={styles.inlineStatus}>
        {selected ? `Ciudad elegida: ${selected}.` : 'Sin ciudad elegida.'}
      </p>
    </div>
  )
}

function ToastExample() {
  const [open, setOpen] = useState(false)

  return (
    <div className={styles.fill}>
      <Button onClick={() => setOpen(true)}>Mostrar notificación</Button>
      <Toast
        action={
          <Button onClick={() => setOpen(false)} size="sm" variant="secondary">
            Deshacer
          </Button>
        }
        description="Los cambios del perfil se guardaron."
        duration={5000}
        onOpenChange={setOpen}
        open={open}
        title="Cambios guardados"
      />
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

function ClientTableExample() {
  const [rows, setRows] = useState(clientPeople)
  const [filter, setFilter] = useState('')
  const columns = useMemo<ColumnDef<PersonRow, unknown>[]>(
    () => [
      ...personColumns,
      {
        id: 'actions',
        header: 'Acciones',
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            appearance="outlined"
            onClick={() =>
              setRows((current) =>
                current.filter((person) => person.id !== row.original.id),
              )
            }
            size="sm"
            variant="danger"
          >
            Eliminar
          </Button>
        ),
      },
    ],
    [],
  )

  return (
    <div className={styles.tableDemo}>
      <InputText
        aria-label="Filtrar personas"
        onChange={(event) => setFilter(event.target.value)}
        placeholder="Filtrar por nombre, rol o ciudad…"
        value={filter}
      />
      <DataTable
        columns={columns}
        data={rows}
        emptyMessage="No quedan personas."
        getRowId={(row) => row.id}
        globalFilter={filter}
        tableLabel="Personas (cliente)"
      />
    </div>
  )
}

function ServerTableExample() {
  const [pageIndex, setPageIndex] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [query, setQuery] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const [hasError, setHasError] = useState(false)

  const sortedRows = useMemo(() => {
    const normalized = normalizeSearch(query.trim())
    const filtered = serverPeople.filter(
      (person) =>
        normalizeSearch(person.name).includes(normalized) ||
        normalizeSearch(person.role).includes(normalized) ||
        normalizeSearch(person.city).includes(normalized),
    )
    const active = sorting[0]
    if (!active) return filtered
    const key = active.id as 'name' | 'role' | 'city'
    return [...filtered].sort(
      (left, right) =>
        left[key].localeCompare(right[key]) * (active.desc ? -1 : 1),
    )
  }, [query, sorting])

  const pageRows = sortedRows.slice(
    pageIndex * pageSize,
    (pageIndex + 1) * pageSize,
  )
  const pageCount = Math.ceil(sortedRows.length / pageSize)

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    setSorting((current) =>
      typeof updater === 'function' ? updater(current) : updater,
    )
    setPageIndex(0)
  }

  return (
    <div className={styles.tableDemo}>
      <FlexBox alignItems="center" gap={2} wrap="wrap">
        <InputText
          aria-label="Buscar en servidor"
          onChange={(event) => {
            setQuery(event.target.value)
            setPageIndex(0)
          }}
          placeholder="Buscar en el conjunto remoto…"
          value={query}
        />
        <Button
          appearance="outlined"
          onClick={() => setHasError(true)}
          size="sm"
          variant="danger"
        >
          Simular error
        </Button>
      </FlexBox>
      <DataTable
        columns={personColumns}
        data={pageRows}
        errorMessage={
          hasError ? 'No se pudo cargar esta página del servidor.' : undefined
        }
        mode="server"
        onRetry={() => setHasError(false)}
        onSortingChange={handleSortingChange}
        pageCount={pageCount}
        pagination={{
          pageIndex,
          pageSize,
          onPageChange: setPageIndex,
          onPageSizeChange: (size) => {
            setPageSize(size)
            setPageIndex(0)
          },
        }}
        rowCount={sortedRows.length}
        sorting={sorting}
        tableLabel="Personas (servidor)"
      />
    </div>
  )
}

function CursorTableExample() {
  const [page, setPage] = useState(0)
  const pageSize = 5
  const totalPages = Math.ceil(cursorPeople.length / pageSize)
  const rows = cursorPeople.slice(page * pageSize, (page + 1) * pageSize)

  return (
    <div className={styles.tableDemo}>
      <DataTable
        columns={cursorColumns}
        cursor={{
          hasNext: page < totalPages - 1,
          hasPrevious: page > 0,
          onNext: () => setPage((current) => current + 1),
          onPrevious: () => setPage((current) => current - 1),
        }}
        data={rows}
        mode="cursor"
        tableLabel="Personas (cursor)"
      />
    </div>
  )
}

type DataMode = 'client' | 'server' | 'cursor'

const dataModes: { label: string; value: DataMode }[] = [
  { label: 'Cliente', value: 'client' },
  { label: 'Servidor', value: 'server' },
  { label: 'Cursor', value: 'cursor' },
]

function DataExamples() {
  const [mode, setMode] = useState<DataMode>('client')

  return (
    <div className={styles.tableDemo}>
      <fieldset aria-label="Modo de paginación" className={styles.segmentGroup}>
        {dataModes.map((option) => (
          <button
            aria-pressed={mode === option.value}
            className={styles.segmentOption}
            key={option.value}
            onClick={() => setMode(option.value)}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </fieldset>

      {mode === 'client' ? (
        <ClientTableExample />
      ) : mode === 'server' ? (
        <ServerTableExample />
      ) : (
        <CursorTableExample />
      )}
    </div>
  )
}

export function CatalogApp() {
  useCatalogNavigation()
  const [preference, setPreference] = useState<ThemePreference>(readStoredTheme)
  const [brand, setBrand] = useState<BrandPreference>(readStoredBrand)
  const [density, setDensity] = useState<DensityPreference>(readStoredDensity)
  const [profile, setProfile] = useState<ProfileValues>({
    name: '',
    password: '',
    bio: '',
    consent: false,
  })
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({})
  const [profileSaved, setProfileSaved] = useState<string | null>(null)
  const [reminder, setReminder] = useState(false)
  const [statusValue, setStatusValue] = useState('active')
  const [cityValue, setCityValue] = useState('')

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = () => {
      document.documentElement.dataset.theme = resolveTheme(preference)
    }

    applyTheme()

    if (preference !== 'system') {
      return
    }

    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [preference])

  useEffect(() => {
    const root = document.documentElement
    if (brand === 'base') {
      root.removeAttribute('data-brand')
    } else {
      root.dataset.brand = brand
    }

    try {
      window.localStorage.setItem(BRAND_STORAGE_KEY, brand)
    } catch {
      // Preference persistence is a progressive enhancement.
    }
  }, [brand])

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference)
    } catch {
      // Preference persistence is a progressive enhancement.
    }
  }, [preference])

  useEffect(() => {
    try {
      window.localStorage.setItem(DENSITY_STORAGE_KEY, density)
    } catch {
      // Density persistence is a progressive enhancement.
    }
  }, [density])

  function updateProfile<Key extends keyof ProfileValues>(
    key: Key,
    value: ProfileValues[Key],
  ) {
    setProfile((current) => ({ ...current, [key]: value }))
  }

  function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors: ProfileErrors = {}
    if (profile.name.trim().length === 0) {
      errors.name = 'Escribe tu nombre.'
    }
    if (profile.password.length < 8) {
      errors.password = 'Usa al menos 8 caracteres.'
    }
    if (!profile.consent) {
      errors.consent = 'Acepta los términos para continuar.'
    }

    setProfileErrors(errors)

    if (Object.keys(errors).length > 0) {
      setProfileSaved(null)
      return
    }

    setProfileSaved(`Perfil guardado para ${profile.name.trim()}.`)
  }

  function resetProfile() {
    setProfile({ name: '', password: '', bio: '', consent: false })
    setProfileErrors({})
    setProfileSaved(null)
  }

  return (
    <div className={styles.page} data-density={density}>
      <a className={styles.skipLink} href="#contenido">
        Saltar al contenido
      </a>

      <header className={styles.siteHeader}>
        <div className={styles.headerInner}>
          <a className={styles.brand} href="#inicio">
            <span aria-hidden="true" className={styles.brandMark}>
              q
            </span>
            <span>quark-ui</span>
          </a>

          <nav aria-label="Contenido" className={styles.nav}>
            <a href="#componentes">Componentes</a>
            <a href="#acciones">Button</a>
            <a href="#formularios">Formularios</a>
            <a href="#interacciones">Interacciones</a>
            <a href="#navegacion">Navegación</a>
            <a href="#composicion">Card</a>
            <a href="#datos">Datos</a>
            <a href="#personalizacion">Tokens</a>
          </nav>

          <div className={styles.headerControls}>
            <fieldset
              aria-label="Tema de la interfaz"
              className={styles.segmentGroup}
            >
              {themeOptions.map((option) => (
                <button
                  aria-pressed={preference === option.value}
                  className={styles.segmentOption}
                  key={option.value}
                  onClick={() => setPreference(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </fieldset>

            <span aria-hidden="true" className={styles.controlDivider} />

            <fieldset
              aria-label="Marca de la interfaz"
              className={styles.segmentGroup}
            >
              {brandOptions.map((option) => (
                <button
                  aria-pressed={brand === option.value}
                  className={styles.segmentOption}
                  key={option.value}
                  onClick={() => setBrand(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </fieldset>

            <span aria-hidden="true" className={styles.controlDivider} />

            <fieldset
              aria-label="Densidad del catálogo"
              className={styles.segmentGroup}
            >
              {densityOptions.map((option) => (
                <button
                  aria-pressed={density === option.value}
                  className={styles.segmentOption}
                  key={option.value}
                  onClick={() => setDensity(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </fieldset>
          </div>
        </div>
      </header>

      <main className={styles.main} id="contenido">
        <section className={styles.hero} id="inicio">
          <div>
            <p className={styles.eyebrow}>Catálogo · Fase 4</p>
            <h1 className={styles.displayTitle}>
              Componentes que viven en tu proyecto.
            </h1>
            <p className={styles.lede}>
              Un catálogo de código fuente instalable. El sitio y el registro
              salen de los mismos archivos: componentes, tipografía, formularios
              y temas se copian dentro de tu aplicación y quedan bajo tu control
              de versiones.
            </p>
            <div className={styles.heroActions}>
              <Button size="lg" onClick={() => setPreference('light')}>
                Probar el tema claro
              </Button>
              <Button
                appearance="outlined"
                size="lg"
                variant="default"
                onClick={() => setPreference('dark')}
              >
                Probar el tema oscuro
              </Button>
            </div>
            <p className={styles.heroIndex}>
              <Link href="#componentes">
                Ver los {componentEntries.length} componentes y sus comandos
              </Link>
            </p>
            <ul className={styles.chips} aria-label="Incluido en la entrega">
              <li>Atomic Design</li>
              <li>CSS Modules</li>
              <li>Alias @/</li>
              <li>
                {componentEntries.length +
                  themeEntries.length +
                  sharedUtilities.length}{' '}
                piezas en el registro
              </li>
            </ul>
          </div>

          <Card
            header={
              <FlexBox
                alignItems="center"
                className={styles.fill}
                justifyContent="spaceBetween"
                wrap="wrap"
              >
                <span className={styles.panelTitle}>Primeros pasos</span>
                <code className={styles.inlineCode}>v{cliPackage.version}</code>
              </FlexBox>
            }
          >
            <div className={styles.fill}>
              <p className={styles.panelHint}>
                Instala el CLI desde npm. `init --configure` prepara el alias y
                los tokens en una app Vite.
              </p>
              <pre className={styles.commands}>
                <code>{`npx ${cliPackage.name}@${cliPackage.version} init --configure
npx ${cliPackage.name}@${cliPackage.version} add card button
npx ${cliPackage.name}@${cliPackage.version} add data-table`}</code>
              </pre>
              <p className={styles.panelHint}>
                Los archivos se escriben en{' '}
                <code className={styles.inlineCode}>src/components</code>. La
                librería no se importa en tiempo de ejecución.
              </p>
              <ul className={styles.panelList}>
                <li>Catálogo y CLI comparten la misma versión.</li>
                <li>Los temas se instalan y se importan por separado.</li>
                <li>Una colisión bloquea toda la escritura.</li>
              </ul>
            </div>
          </Card>
        </section>

        <section
          aria-labelledby="componentes-title"
          className={styles.section}
          id="componentes"
        >
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Índice</p>
            <h2 className={styles.sectionTitle} id="componentes-title">
              Todos los componentes
            </h2>
            <p className={styles.sectionLede}>
              Cada ficha reúne el comando de instalación, el import local, las
              dependencias transitivas y el enlace a su demostración. La versión
              del comando sale del paquete publicado.
            </p>
          </div>
          <ComponentIndex />
        </section>

        <section className={styles.section} id="acciones">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Átomos · Actions</p>
            <h2 className={styles.sectionTitle}>Button</h2>
            <p className={styles.sectionLede}>
              Siete variantes, dos apariencias y tres tamaños. Conserva{' '}
              <code className={styles.inlineCode}>type=&quot;button&quot;</code>{' '}
              por defecto, reenvía el ref y acepta cualquier atributo nativo.
            </p>
          </div>

          <Card
            header={
              <FlexBox
                alignItems="center"
                className={styles.fill}
                justifyContent="spaceBetween"
                wrap="wrap"
              >
                <div>
                  <h3 className={styles.cardTitle}>Variantes y apariencias</h3>
                  <p className={styles.cardHint}>
                    La acción principal y el foco usan tokens distintos.
                  </p>
                </div>
                <code className={styles.inlineCode}>appearance</code>
              </FlexBox>
            }
          >
            <FlexBox
              className={styles.fill}
              direction="column"
              gap={6}
              alignItems="stretch"
            >
              <div>
                <p className={styles.groupLabel}>Filled</p>
                <div className={styles.buttonRow}>
                  {filledVariants.map((item) => (
                    <Button key={item.variant} variant={item.variant}>
                      {item.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <p className={styles.groupLabel}>Outlined</p>
                <div className={styles.buttonRow}>
                  {filledVariants.map((item) => (
                    <Button
                      appearance="outlined"
                      key={item.variant}
                      variant={item.variant}
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <p className={styles.groupLabel}>Tamaños</p>
                <FlexBox alignItems="center" gap={3} wrap="wrap">
                  {sizes.map((size) => (
                    <Button key={size} size={size}>
                      {size}
                    </Button>
                  ))}
                  <Button disabled size="md">
                    Deshabilitado
                  </Button>
                </FlexBox>
              </div>

              <div>
                <p className={styles.groupLabel}>Hover optativo</p>
                <FlexBox alignItems="center" gap={3} wrap="wrap">
                  <Button scaleOnHover>Hover con escala</Button>
                  <Button variant="secondary">Vecino estable</Button>
                </FlexBox>
                <p className={styles.cardHint}>
                  La prop{' '}
                  <code className={styles.inlineCode}>scaleOnHover</code> crece
                  un 3 % sin mover el contenido.
                </p>
              </div>

              <div>
                <p className={styles.groupLabel}>Ancho completo</p>
                <Button fullWidth size="lg">
                  Continuar
                </Button>
              </div>
            </FlexBox>
          </Card>
        </section>

        <section className={styles.section} id="formularios">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Moléculas · Forms</p>
            <h2 className={styles.sectionTitle}>Formularios accesibles</h2>
            <p className={styles.sectionLede}>
              Field conecta etiqueta, ayuda, error y control. Los tamaños se
              comparten con Button y la contraseña conserva el valor al cambiar
              de visibilidad.
            </p>
          </div>

          <div className={styles.demoGrid}>
            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Perfil completo</h3>
                    <p className={styles.cardHint}>Formulario nativo</p>
                  </div>
                  <Badge variant="success">Activo</Badge>
                </FlexBox>
              }
              footer={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  gap={3}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <p className={styles.footerHint}>
                    Los valores se envían con el formulario.
                  </p>
                  <FlexBox gap={2}>
                    <Button
                      appearance="outlined"
                      onClick={resetProfile}
                      variant="default"
                    >
                      Cancelar
                    </Button>
                    <Button form="profile-form" type="submit">
                      Guardar cambios
                    </Button>
                  </FlexBox>
                </FlexBox>
              }
            >
              <form
                className={styles.fill}
                id="profile-form"
                noValidate
                onSubmit={handleProfileSubmit}
              >
                <FlexBox direction="column" alignItems="stretch" gap={4}>
                  <Field
                    description="Se guarda solo en esta demo."
                    error={profileErrors.name}
                    id="display-name"
                    label="Nombre"
                    required
                  >
                    <InputText
                      autoComplete="name"
                      error={Boolean(profileErrors.name)}
                      iconStart={<UserIcon />}
                      name="displayName"
                      onChange={(event) =>
                        updateProfile('name', event.target.value)
                      }
                      placeholder="Ada Lovelace"
                      required
                      value={profile.name}
                    />
                  </Field>

                  <Field
                    description="Mínimo 8 caracteres."
                    error={profileErrors.password}
                    id="account-password"
                    label="Contraseña"
                    required
                  >
                    <InputPassword
                      autoComplete="new-password"
                      error={Boolean(profileErrors.password)}
                      name="password"
                      onChange={(event) =>
                        updateProfile('password', event.target.value)
                      }
                      required
                      value={profile.password}
                    />
                  </Field>

                  <Field
                    description="Cuéntanos qué construyes."
                    id="bio"
                    label="Descripción"
                  >
                    <TextArea
                      name="bio"
                      onChange={(event) =>
                        updateProfile('bio', event.target.value)
                      }
                      placeholder="Una descripción breve…"
                      rows={3}
                      value={profile.bio}
                    />
                  </Field>

                  <div className={styles.checkboxField}>
                    <label className={styles.checkboxRow} htmlFor="consent">
                      <Checkbox
                        id="consent"
                        aria-describedby={
                          profileErrors.consent ? 'consent-error' : undefined
                        }
                        aria-invalid={Boolean(profileErrors.consent)}
                        checked={profile.consent}
                        error={Boolean(profileErrors.consent)}
                        name="consent"
                        onChange={(event) =>
                          updateProfile('consent', event.target.checked)
                        }
                        required
                      />
                      <Text variant="span" typographySize="small">
                        Acepto los términos de esta demo.
                      </Text>
                    </label>
                    {profileErrors.consent ? (
                      <Text
                        className={styles.fieldError}
                        id="consent-error"
                        typographySize="small"
                      >
                        {profileErrors.consent}
                      </Text>
                    ) : null}
                  </div>

                  <Text
                    aria-live="polite"
                    className={styles.status}
                    role="status"
                    typographySize="small"
                  >
                    {profileSaved ?? 'Todavía no hay cambios guardados.'}
                  </Text>
                </FlexBox>
              </form>
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>React Hook Form</h3>
                    <p className={styles.cardHint}>
                      register + Controller, solo en el sitio
                    </p>
                  </div>
                  <code className={styles.inlineCode}>demo</code>
                </FlexBox>
              }
            >
              <HookFormExample />
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>RadioGroup</h3>
                    <p className={styles.cardHint}>
                      Radios nativos y descripciones
                    </p>
                  </div>
                  <Badge variant="secondary">Elección</Badge>
                </FlexBox>
              }
            >
              <RadioGroup defaultValue="monthly" label="Plan de facturación">
                <RadioGroupItem
                  description="Facturación mes a mes."
                  label="Mensual"
                  value="monthly"
                />
                <RadioGroupItem
                  description="Dos meses de regalo."
                  label="Anual"
                  value="yearly"
                />
                <RadioGroupItem disabled label="Empresa" value="enterprise" />
              </RadioGroup>
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Switch</h3>
                    <p className={styles.cardHint}>
                      Estado inmediato y descripción
                    </p>
                  </div>
                  <Badge variant="success">Interruptor</Badge>
                </FlexBox>
              }
            >
              <FlexBox alignItems="stretch" direction="column" gap={4}>
                <Switch
                  defaultChecked
                  description="Incluye el resumen de la actividad."
                  label="Resumen semanal"
                />
                <Switch
                  description="Reduce el espaciado del catálogo."
                  label="Modo compacto de la demo"
                />
                <Switch disabled label="Avisos deshabilitados" />
              </FlexBox>
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>MultiSelect</h3>
                    <p className={styles.cardHint}>
                      Etiquetas y búsqueda local
                    </p>
                  </div>
                  <Badge variant="primary">Selección múltiple</Badge>
                </FlexBox>
              }
            >
              <MultiSelect
                defaultValue={['design', 'frontend']}
                label="Habilidades"
                options={[
                  { label: 'Diseño', value: 'design' },
                  { label: 'Frontend', value: 'frontend' },
                  {
                    disabled: true,
                    label: 'Datos (no disponible)',
                    value: 'data',
                  },
                  { label: 'Producto', value: 'product' },
                  { label: 'Calidad', value: 'quality' },
                ]}
                placeholder="Elige habilidades"
                searchMode="local"
              />
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>AutocompleteInput</h3>
                    <p className={styles.cardHint}>
                      Texto libre con sugerencias locales
                    </p>
                  </div>
                  <Badge variant="secondary">Autocompletar</Badge>
                </FlexBox>
              }
            >
              <AutocompleteExample />
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>DatePicker</h3>
                    <p className={styles.cardHint}>
                      Calendario, límites y encabezado
                    </p>
                  </div>
                  <Badge variant="warning">Fecha</Badge>
                </FlexBox>
              }
            >
              <DatePickerExample />
            </Card>
          </div>
        </section>

        <section className={styles.section} id="interacciones">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Moléculas · Interacciones</p>
            <h2 className={styles.sectionTitle}>
              Select, diálogo, acordeón, tabs, popover y menú
            </h2>
            <p className={styles.sectionLede}>
              Un solo Select para selección simple, búsqueda local y búsqueda
              remota. Diálogo, acordeón, tabs, popover y ActionMenu conservan
              foco, teclado y movimiento reducido.
            </p>
          </div>

          <div className={styles.demoGrid}>
            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Select</h3>
                    <p className={styles.cardHint}>none, local y remote</p>
                  </div>
                  <Badge variant="primary">Combobox</Badge>
                </FlexBox>
              }
            >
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
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Diálogo con capas</h3>
                    <p className={styles.cardHint}>
                      Host de overlays y scroll interno
                    </p>
                  </div>
                  <Badge variant="secondary">Dialog</Badge>
                </FlexBox>
              }
            >
              <div className={styles.fill}>
                <Text typographySize="small">
                  El diálogo usa el elemento nativo, bloquea el scroll del
                  documento y devuelve el foco al cerrar. El Select se monta
                  dentro de su host para seguir en el ámbito correcto.
                </Text>
                <Separator spacing="sm" />
                <DialogExample />
              </div>
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Acordeón</h3>
                    <p className={styles.cardHint}>
                      Múltiple, con relaciones ARIA
                    </p>
                  </div>
                  <Badge variant="default">Accordion</Badge>
                </FlexBox>
              }
            >
              <div className={styles.fill}>
                <Accordion defaultValue={['components']} type="multiple">
                  <AccordionItem value="components">
                    <AccordionTrigger>
                      ¿Qué se copia al instalar?
                    </AccordionTrigger>
                    <AccordionContent>
                      <Text typographySize="small">
                        Solo TSX, CSS Modules y los helpers compartidos que
                        necesita cada pieza. El CLI deduplica archivos y bloquea
                        la operación si encuentra una colisión.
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
                        editorial se instalan por separado y se importan después
                        de los tokens.
                      </Text>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="updates">
                    <AccordionTrigger>
                      ¿Puedo editar los archivos?
                    </AccordionTrigger>
                    <AccordionContent>
                      <Text typographySize="small">
                        Sí. Cada copia es tuya. Una reinstalación detecta el
                        cambio y se detiene en lugar de sobrescribirla.
                      </Text>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Tabs</h3>
                    <p className={styles.cardHint}>
                      Flechas, Home, End y activación manual
                    </p>
                  </div>
                  <Badge variant="success">Tabs</Badge>
                </FlexBox>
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
                        La vista previa conserva su contenido al cambiar de
                        pestaña. El panel inactivo queda montado y oculto.
                      </Text>
                      <Button size="sm" variant="secondary">
                        Ver más
                      </Button>
                    </FlexBox>
                  </TabsContent>
                  <TabsContent value="code">
                    <pre className={styles.commands}>
                      <code>{`npx ${cliPackage.name}@${cliPackage.version} add tabs`}</code>
                    </pre>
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
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Popover</h3>
                    <p className={styles.cardHint}>
                      Foco inicial, Escape y clic externo
                    </p>
                  </div>
                  <Badge variant="warning">Popover</Badge>
                </FlexBox>
              }
            >
              <div className={styles.fill}>
                <Text typographySize="small">
                  El contenido se monta en el host de overlays, recibe el foco
                  al abrir y devuelve el foco al disparador al cerrar con
                  Escape.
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
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>ActionMenu</h3>
                    <p className={styles.cardHint}>
                      Flechas, acciones deshabilitadas y peligro
                    </p>
                  </div>
                  <Badge variant="danger">Menú</Badge>
                </FlexBox>
              }
            >
              <ActionMenuExample />
            </Card>
          </div>
        </section>

        <section className={styles.section} id="navegacion">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Moléculas · Navigation</p>
            <h2 className={styles.sectionTitle}>Breadcrumbs</h2>
            <p className={styles.sectionLede}>
              La ruta usa enlaces reales, separadores decorativos y{' '}
              <code className={styles.inlineCode}>aria-current</code> en la
              página actual.
            </p>
          </div>

          <div className={styles.demoGrid}>
            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Ruta de navegación</h3>
                    <p className={styles.cardHint}>Enlaces y página actual</p>
                  </div>
                  <Badge variant="secondary">Breadcrumbs</Badge>
                </FlexBox>
              }
            >
              <Breadcrumbs
                items={[
                  { href: '#inicio', label: 'Inicio' },
                  { href: '#componentes', label: 'Componentes' },
                  { href: '#navegacion', label: 'Navegación' },
                  { label: 'Breadcrumbs' },
                ]}
              />
            </Card>
          </div>
        </section>

        <section className={styles.section} id="composicion">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Molécula · Composition</p>
            <h2 className={styles.sectionTitle}>Card y estados</h2>
            <p className={styles.sectionLede}>
              Card compone FlexBox con encabezado, contenido y pie. La acción es
              un control real; los estados combinan texto, forma y movimiento.
            </p>
          </div>

          <div className={styles.demoGrid}>
            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Resumen de la entrega</h3>
                    <p className={styles.cardHint}>
                      Dependencias del consumidor
                    </p>
                  </div>
                  <Badge variant="primary">Fase 2</Badge>
                </FlexBox>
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
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <h3 className={styles.cardTitle}>Estados y feedback</h3>
                  <Badge variant="warning">Demo</Badge>
                </FlexBox>
              }
            >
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
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Alert</h3>
                    <p className={styles.cardHint}>
                      Mensajes con icono y cierre opcional
                    </p>
                  </div>
                  <Badge variant="warning">Feedback</Badge>
                </FlexBox>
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
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Toast</h3>
                    <p className={styles.cardHint}>
                      Cierre manual y temporizador
                    </p>
                  </div>
                  <Badge variant="primary">Transitorio</Badge>
                </FlexBox>
              }
            >
              <ToastExample />
            </Card>

            <Card
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>Avatar</h3>
                    <p className={styles.cardHint}>
                      Imagen, iniciales y tamaños
                    </p>
                  </div>
                  <Badge variant="secondary">Identidad</Badge>
                </FlexBox>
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
              header={
                <FlexBox
                  alignItems="center"
                  className={styles.fill}
                  justifyContent="spaceBetween"
                  wrap="wrap"
                >
                  <div>
                    <h3 className={styles.cardTitle}>EmptyState</h3>
                    <p className={styles.cardHint}>
                      Sin datos, con una acción clara
                    </p>
                  </div>
                  <Badge variant="default">Vacío</Badge>
                </FlexBox>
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

        <section className={styles.section} id="datos">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Organismos · Data</p>
            <h2 className={styles.sectionTitle}>
              Tablas con tres paginaciones
            </h2>
            <p className={styles.sectionLede}>
              TanStack Table v8 en el cliente, páginas controladas por la app o
              navegación por cursor. Los totales solo aparecen cuando se
              conocen.
            </p>
          </div>

          <Card
            header={
              <FlexBox
                alignItems="center"
                className={styles.fill}
                justifyContent="spaceBetween"
                wrap="wrap"
              >
                <div>
                  <h3 className={styles.cardTitle}>DataTable</h3>
                  <p className={styles.cardHint}>
                    Orden, filtros, acciones y estados
                  </p>
                </div>
                <Badge variant="primary">TanStack v8</Badge>
              </FlexBox>
            }
          >
            <DataExamples />
          </Card>
        </section>

        <section className={styles.section} id="personalizacion">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Tokens</p>
            <h2 className={styles.sectionTitle}>Un tema, muchos ámbitos</h2>
            <p className={styles.sectionLede}>
              El modo se activa con{' '}
              <code className={styles.inlineCode}>data-theme</code> y la marca
              con <code className={styles.inlineCode}>data-brand</code>. Los
              temas son optativos y se importan después de los tokens base.
            </p>
          </div>

          <div className={styles.tokensGrid}>
            <Card
              header={
                <span className={styles.panelTitle}>Personalización local</span>
              }
            >
              <div className={styles.fill}>
                <p className={styles.panelHint}>
                  Ajusta una variable en tu propio CSS. No necesitas volver a
                  instalar nada.
                </p>
                <pre className={styles.commands}>
                  <code>{`[data-brand='editorial'] {
  --color-primary: #be185d;
  --color-primary-action: #1a1917;
  --border-radius-md: 10px;
}`}</code>
                </pre>
              </div>
            </Card>

            <Card
              header={<span className={styles.panelTitle}>Tipografía</span>}
            >
              <div className={styles.typographyStack}>
                <Title
                  typographySize="large"
                  typographyWeight="bold"
                  variant="h3"
                >
                  Escala compartida
                </Title>
                <Text typographySize="normal">
                  Texto normal para cuerpo y ayudas.
                </Text>
                <Text className={styles.mutedText} typographySize="small">
                  Texto secundario con menos énfasis.
                </Text>
                <Link href="#formularios">Ir al formulario</Link>
              </div>
            </Card>

            <Card
              header={
                <span className={styles.panelTitle}>Archivos instalados</span>
              }
            >
              <div className={styles.fill}>
                <ul className={styles.fileList}>
                  <li>
                    <code>atoms/button</code>
                    <span>TSX + CSS Module</span>
                  </li>
                  <li>
                    <code>atoms/flex-box</code>
                    <span>Layout tipado</span>
                  </li>
                  <li>
                    <code>atoms/input-text</code>
                    <span>Iconos y contraseña</span>
                  </li>
                  <li>
                    <code>molecules/field</code>
                    <span>Etiqueta, ayuda y error</span>
                  </li>
                  <li>
                    <code>molecules/card</code>
                    <span>Composición</span>
                  </li>
                </ul>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <footer className={styles.siteFooter}>
        <div className={styles.footerInner}>
          <p>
            quark-ui · Fase 4. Sin publicación, sin API y sin dependencias de
            ejecución en los componentes.
          </p>
          <Link href="#inicio">Volver arriba</Link>
        </div>
      </footer>
    </div>
  )
}
