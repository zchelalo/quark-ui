import { useEffect, useRef, useState } from 'react'
import styles from '@/catalog/catalog.module.css'
import { FlexBox } from '@/components/atoms/flex-box'
import { Field } from '@/components/molecules/field'
import { Select } from '@/components/molecules/select'
import type { SelectOption } from '@/components/molecules/select/types'
import { normalizeSearchText } from '@/lib/search-utils'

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

function RemotePeopleSelect() {
  const [query, setQuery] = useState('')
  const [value, setValue] = useState('')
  const [selectedLabel, setSelectedLabel] = useState('')
  const [page, setPage] = useState(0)
  const [options, setOptions] = useState<SelectOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isError, setIsError] = useState(false)
  const loadMoreTimer = useRef<number | undefined>(undefined)

  const normalizedQuery = normalizeSearchText(query)
  const matchingPeople = people.filter((name) =>
    normalizeSearchText(name).includes(normalizedQuery),
  )

  useEffect(() => {
    let cancelled = false
    if (loadMoreTimer.current !== undefined) {
      window.clearTimeout(loadMoreTimer.current)
      loadMoreTimer.current = undefined
    }
    setIsLoading(true)
    setIsLoadingMore(false)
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
        normalizeSearchText(name).includes(normalizedQuery),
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
      if (loadMoreTimer.current !== undefined) {
        window.clearTimeout(loadMoreTimer.current)
        loadMoreTimer.current = undefined
      }
    }
  }, [normalizedQuery])

  const loadMore = () => {
    if (isLoading || isLoadingMore || isError) return
    setIsLoadingMore(true)
    const nextPage = page + 1
    if (loadMoreTimer.current !== undefined) {
      window.clearTimeout(loadMoreTimer.current)
    }
    loadMoreTimer.current = window.setTimeout(() => {
      loadMoreTimer.current = undefined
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

export function SelectExamples() {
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
