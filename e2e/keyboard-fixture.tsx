import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@/app/base.css'
import '@/app/tokens.css'
import { Button } from '@/components/atoms/button'
import { AutocompleteInput } from '@/components/molecules/autocomplete-input'
import { Dialog } from '@/components/molecules/dialog'
import { MultiSelect } from '@/components/molecules/multi-select'
import { Select } from '@/components/molecules/select'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/molecules/tabs'

const selectOptions = [
  { label: 'Atlas', value: 'atlas' },
  { label: 'Bravo', value: 'bravo' },
]

function EditorDialog() {
  const [open, setOpen] = useState(false)
  const editorRef = useRef<HTMLDivElement>(null)

  return (
    <section>
      <Button onClick={() => setOpen(true)}>Abrir diálogo de prueba</Button>
      <Dialog
        footer={
          <div>
            <Button onClick={() => setOpen(false)} variant="default">
              Cancelar prueba
            </Button>
            <Button onClick={() => setOpen(false)}>Guardar prueba</Button>
            {/* biome-ignore lint/a11y/noPositiveTabindex: verifica el orden nativo de tabulación. */}
            <button tabIndex={1} type="button">
              Atajo positivo
            </button>
          </div>
        }
        initialFocusRef={editorRef}
        onClose={() => setOpen(false)}
        open={open}
        title="Diálogo de prueba"
      >
        <div
          contentEditable
          id="dialog-editor"
          ref={editorRef}
          suppressContentEditableWarning
        >
          Editor de notas
        </div>
      </Dialog>
    </section>
  )
}

function FallbackDialog() {
  const [open, setOpen] = useState(false)
  const disabledRef = useRef<HTMLButtonElement>(null)

  return (
    <section>
      <Button onClick={() => setOpen(true)}>Abrir diálogo con marcador</Button>
      <Dialog
        initialFocusRef={disabledRef}
        onClose={() => setOpen(false)}
        open={open}
        title="Diálogo con marcador"
      >
        <button disabled ref={disabledRef} type="button">
          Deshabilitado
        </button>
        <div
          contentEditable
          data-dialog-initial-focus=""
          id="fallback-editor"
          suppressContentEditableWarning
        >
          Editor de respaldo
        </div>
      </Dialog>
    </section>
  )
}

function RetryAutocomplete() {
  const [status, setStatus] = useState<'error' | 'loading' | 'ready'>('error')
  const [options, setOptions] = useState<
    Array<{ label: string; value: string }>
  >([])
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => {
      if (timer.current !== undefined) {
        window.clearTimeout(timer.current)
      }
    }
  }, [])

  const handleRetry = () => {
    setStatus('loading')
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current)
    }
    timer.current = window.setTimeout(() => {
      setOptions([{ label: 'Ada Lovelace', value: 'ada' }])
      setStatus('ready')
    }, 250)
  }

  return (
    <section>
      <AutocompleteInput
        errorMessage={
          status === 'error' ? 'No se pudo cargar la ciudad.' : undefined
        }
        isLoading={status === 'loading'}
        label="Ciudad de prueba"
        loadingLabel="Cargando resultados…"
        mode="remote"
        onRetry={handleRetry}
        options={options}
      />
    </section>
  )
}

function NonModalDialog() {
  return (
    <section>
      <dialog aria-label="No modal" open style={{ position: 'static' }}>
        <Select
          aria-label="Proyecto no modal"
          options={selectOptions}
          searchMode="local"
        />
      </dialog>
      <button id="after-nonmodal" type="button">
        Después del diálogo no modal
      </button>
    </section>
  )
}

function PortalFormOrder() {
  return (
    <section aria-label="Formulario de orden">
      <button type="button">Antes</button>
      <MultiSelect
        label="Habilidades de prueba"
        options={[
          { label: 'Diseño', value: 'design' },
          { label: 'Frontend', value: 'frontend' },
        ]}
        searchMode="local"
      />
      <div contentEditable id="between-editor" suppressContentEditableWarning>
        Editor intermedio
      </div>
      <button type="button">Después</button>
    </section>
  )
}

function DetailsDialog() {
  const [open, setOpen] = useState(false)

  return (
    <section>
      <Button onClick={() => setOpen(true)}>Abrir diálogo con detalles</Button>
      <Dialog
        onClose={() => setOpen(false)}
        open={open}
        title="Diálogo con detalles"
      >
        <details>
          <summary>Opciones avanzadas</summary>
          <button id="details-last" type="button">
            Campo avanzado
          </button>
        </details>
      </Dialog>
    </section>
  )
}

function DetailsInitialFocusDialog() {
  const [open, setOpen] = useState(false)
  const detailsRef = useRef<HTMLDetailsElement>(null)

  return (
    <section>
      <Button onClick={() => setOpen(true)}>
        Abrir diálogo con foco en details
      </Button>
      <Dialog
        initialFocusRef={detailsRef}
        onClose={() => setOpen(false)}
        open={open}
        title="Diálogo con foco en details"
      >
        <details ref={detailsRef} tabIndex={-1}>
          <summary>Opciones plegadas</summary>
          <button type="button">Campo oculto</button>
        </details>
        <button type="button">Siguiente control</button>
      </Dialog>
    </section>
  )
}

function FieldsetTabs() {
  return (
    <section id="fieldset-tabs">
      <Tabs defaultValue="two">
        <TabsList aria-label="Pestañas con fieldset">
          <fieldset
            disabled
            style={{ border: 0, display: 'contents', margin: 0, padding: 0 }}
          >
            <TabsTrigger value="one">Uno</TabsTrigger>
          </fieldset>
          <TabsTrigger value="two">Dos</TabsTrigger>
          <TabsTrigger value="three">Tres</TabsTrigger>
        </TabsList>
        <TabsContent value="one">Panel uno</TabsContent>
        <TabsContent value="two">Panel dos</TabsContent>
        <TabsContent value="three">Panel tres</TabsContent>
      </Tabs>
    </section>
  )
}

function KeyboardFixture() {
  return (
    <main>
      <h1>Fixture de teclado</h1>
      <EditorDialog />
      <FallbackDialog />
      <RetryAutocomplete />
      <NonModalDialog />
      <PortalFormOrder />
      <DetailsDialog />
      <DetailsInitialFocusDialog />
      <FieldsetTabs />
    </main>
  )
}

const container = document.getElementById('root')

if (!container) {
  throw new Error('No se encontró el nodo #root del fixture.')
}

createRoot(container).render(
  <StrictMode>
    <KeyboardFixture />
  </StrictMode>,
)
