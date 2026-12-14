import {
  isPublishedItem,
  publishedInstallCommand,
} from '@/catalog/published-items'

interface Declaration {
  name: string
  layer: string
  files: string[]
  requires?: string[]
  dependencies?: Record<string, string>
}

interface ComponentDoc {
  name: string
  exportName: string
  description: string
  demo: string
  demoLabel: string
  props: string[]
  variants?: string
  tokens?: string
  notes?: string
  installNote?: string
}

export interface ComponentEntry extends ComponentDoc {
  layer: string
  importPath: string
  command: string | null
  published: boolean
  localDependencies: string[]
  npmDependencies: { name: string; version: string }[]
}

export interface ThemeEntry {
  name: string
  title: string
  description: string
  command: string | null
  published: boolean
  importPath: string
}

const declarations = Object.values(
  import.meta.glob('../../registry/items/*.json', {
    eager: true,
    import: 'default',
  }) as Record<string, Declaration>,
)
const declarationByName = new Map(
  declarations.map((declaration) => [declaration.name, declaration]),
)

const docs: ComponentDoc[] = [
  {
    name: 'box',
    exportName: 'Box',
    description:
      'Contenedor semántico con variante de elemento, spacing y superficie de control.',
    demo: '#formularios',
    demoLabel: 'Ver en formularios',
    props: ['variant', 'padding', 'margin', 'controlSurface'],
    tokens: '--spacing-*, --color-surface',
    notes: 'Base de FlexBox y Card. No impone un reset global.',
  },
  {
    name: 'flex-box',
    exportName: 'FlexBox',
    description:
      'Distribución flex tipada con dirección, alineación, gap y wrap.',
    demo: '#composicion',
    demoLabel: 'Ver en Card',
    props: [
      'direction',
      'alignItems',
      'justifyContent',
      'gap',
      'wrap',
      'padding',
      'margin',
    ],
    tokens: '--spacing-*, --color-surface',
    notes: 'Si omites una prop, se conserva el style del consumidor.',
  },
  {
    name: 'text',
    exportName: 'Text',
    description:
      'Texto con escala tipográfica y elemento semántico configurable.',
    demo: '#personalizacion',
    demoLabel: 'Ver tipografía',
    props: [
      'typographySize',
      'typographyWeight',
      'typographyTextStyle',
      'variant',
    ],
    tokens: '--font-size-*, --line-height-*',
    notes: 'Incluye typography.css y los helpers compartidos al instalarse.',
  },
  {
    name: 'title',
    exportName: 'Title',
    description: 'Encabezado con jerarquía independiente del tamaño visual.',
    demo: '#personalizacion',
    demoLabel: 'Ver tipografía',
    props: ['variant', 'typographySize', 'typographyWeight'],
    tokens: '--font-size-*, --line-height-*',
    notes: 'El tamaño no cambia el nivel de encabezado.',
  },
  {
    name: 'label',
    exportName: 'Label',
    description: 'Etiqueta asociada a un control mediante htmlFor.',
    demo: '#formularios',
    demoLabel: 'Ver formularios',
    props: ['htmlFor', 'required', 'typographySize'],
    tokens: '--font-size-*, --color-foreground',
  },
  {
    name: 'link',
    exportName: 'Link',
    description:
      'Ancla real con estilos que puede envolver el router de la aplicación.',
    demo: '#personalizacion',
    demoLabel: 'Ver tipografía',
    props: ['href', 'underlined', 'typographySize'],
    tokens: '--color-link',
  },
  {
    name: 'separator',
    exportName: 'Separator',
    description: 'Separador visual con orientación horizontal o vertical.',
    demo: '#composicion',
    demoLabel: 'Ver composición',
    props: ['orientation'],
    tokens: '--color-border',
    notes: 'Es decorativo; no sustituye una separación semántica.',
  },
  {
    name: 'button',
    exportName: 'Button',
    description:
      'Acción principal con variantes, apariencias, tamaños, carga e iconos.',
    demo: '#acciones',
    demoLabel: 'Ver acciones',
    props: [
      'variant',
      'appearance',
      'size',
      'fullWidth',
      'isLoading',
      'iconStart',
      'iconEnd',
      'scaleOnHover',
    ],
    variants:
      'variant: primary, secondary, default, danger, success, warning, ghost',
    tokens: '--color-primary-action, --border-radius-md',
    notes: 'type="button" por defecto. IconButton exige un nombre accesible.',
  },
  {
    name: 'icon-button',
    exportName: 'IconButton',
    description:
      'Botón compacto solo con icono y el mismo lenguaje visual que Button.',
    demo: '#interacciones',
    demoLabel: 'Ver en tooltip',
    props: ['aria-label', 'size', 'variant', 'appearance', 'isLoading'],
    tokens: '--color-primary-action, --border-radius-md',
    notes: 'El nombre accesible es obligatorio; el icono se marca decorativo.',
  },
  {
    name: 'input-text',
    exportName: 'InputText',
    description:
      'Campo de texto nativo con tamaño de control e iconos opcionales.',
    demo: '#formularios',
    demoLabel: 'Ver formularios',
    props: ['controlSize', 'iconStart', 'iconEnd', 'error'],
    tokens: '--color-control, --color-border',
    notes: 'Conserva ref, atributos HTML y relaciones aria del consumidor.',
  },
  {
    name: 'input-password',
    exportName: 'InputPassword',
    description:
      'Campo de contraseña con visibilidad alternable sin perder valor ni foco.',
    demo: '#formularios',
    demoLabel: 'Ver formularios',
    props: ['controlSize', 'error', 'etiquetas de mostrar y ocultar'],
    tokens: '--color-control, --color-border',
    notes:
      'Compatible con gestores de contraseñas; requiere etiqueta accesible.',
  },
  {
    name: 'text-area',
    exportName: 'TextArea',
    description: 'Área de texto con filas, resize y crecimiento controlado.',
    demo: '#formularios',
    demoLabel: 'Ver formularios',
    props: ['rows', 'resize', 'maxRows', 'error'],
    tokens: '--color-control, --color-border',
  },
  {
    name: 'checkbox',
    exportName: 'Checkbox',
    description: 'Casilla nativa con estado de error y foco visible.',
    demo: '#formularios',
    demoLabel: 'Ver formularios',
    props: ['checked', 'defaultChecked', 'disabled', 'error'],
    tokens: '--color-primary, --color-border',
  },
  {
    name: 'field',
    exportName: 'Field',
    description:
      'Composición de etiqueta, ayuda, error y control con IDs estables.',
    demo: '#formularios',
    demoLabel: 'Ver formularios',
    props: ['label', 'hint', 'error', 'required', 'children'],
    tokens: '--color-danger, --color-muted-foreground',
    notes: 'Conserva htmlFor, aria-describedby y aria-invalid del consumidor.',
  },
  {
    name: 'radio-group',
    exportName: 'RadioGroup',
    description:
      'Grupo de radios nativos con etiqueta, descripciones y orientación configurable.',
    demo: '#formularios',
    demoLabel: 'Probar el grupo',
    props: [
      'label',
      'name',
      'value',
      'defaultValue',
      'onValueChange',
      'orientation',
      'disabled',
      'RadioGroupItem',
    ],
    variants: 'vertical · horizontal',
    tokens: '--color-primary, --color-border-strong, --color-focus',
    notes:
      'RadioGroupItem conserva el nombre accesible y asocia la descripción con aria-describedby.',
  },
  {
    name: 'switch',
    exportName: 'Switch',
    description:
      'Interruptor nativo con etiqueta, descripción y estado controlado o autónomo.',
    demo: '#formularios',
    demoLabel: 'Probar el interruptor',
    props: [
      'label',
      'description',
      'checked',
      'defaultChecked',
      'onCheckedChange',
      'disabled',
      'name',
    ],
    tokens: '--color-primary, --color-border-strong, --color-focus',
    notes:
      'Usa un checkbox nativo con role="switch"; el teclado y el envío de formularios son los del control original.',
  },
  {
    name: 'alert',
    exportName: 'Alert',
    description:
      'Mensaje contextual con variantes, icono, acciones y cierre opcional.',
    demo: '#composicion',
    demoLabel: 'Ver alertas',
    props: [
      'variant',
      'title',
      'children',
      'actions',
      'icon',
      'dismissible',
      'onDismiss',
      'role',
    ],
    variants: 'info · success · warning · danger',
    tokens: '--color-*-soft, --color-*, --border-radius-md',
    notes:
      'Usa role="status" por defecto; cambia a role="alert" solo cuando el mensaje deba interrumpir.',
  },
  {
    name: 'toast',
    exportName: 'Toast',
    description:
      'Notificación transitoria con cierre manual, acción y pausa al interactuar.',
    demo: '#composicion',
    demoLabel: 'Probar el toast',
    props: [
      'open',
      'onOpenChange',
      'title',
      'description',
      'variant',
      'placement',
      'duration',
      'action',
      'portalContainer',
    ],
    variants: 'info · success · warning · danger · cuatro posiciones',
    tokens: '--color-*, --shadow-md, --z-index-toast',
    notes:
      'Se anuncia con role="status"; placement acepta top-start, top-end, bottom-start y bottom-end. Duración 0 lo deja abierto y el temporizador se pausa con puntero o foco.',
  },
  {
    name: 'avatar',
    exportName: 'Avatar',
    description:
      'Avatar con imagen, iniciales de respaldo, tamaños y forma configurable.',
    demo: '#composicion',
    demoLabel: 'Ver avatares',
    props: ['name', 'src', 'alt', 'fallback', 'size', 'shape'],
    variants: 'sm · md · lg · circle · square',
    tokens: '--color-surface-strong, --color-foreground, --border-radius-full',
    notes:
      'Si la imagen falla, muestra las iniciales con un nombre accesible; nunca deja un hueco sin etiqueta.',
  },
  {
    name: 'empty-state',
    exportName: 'EmptyState',
    description:
      'Estado vacío con icono, título, descripción y una acción opcional.',
    demo: '#composicion',
    demoLabel: 'Ver el estado vacío',
    props: [
      'title',
      'description',
      'icon',
      'action',
      'headingLevel',
      'compact',
    ],
    variants: 'h2 · h3 · h4 · compact',
    tokens: '--color-border-strong, --color-surface, --color-muted-foreground',
    notes:
      'El título conserva una jerarquía real; el icono por defecto es decorativo y puede sustituirse o ocultarse.',
  },
  {
    name: 'status-indicator',
    exportName: 'StatusIndicator',
    description:
      'Indicador compacto de estado con punto de color y etiqueta accesible.',
    demo: '#composicion',
    demoLabel: 'Ver estados',
    props: ['label', 'tone', 'dotOnly'],
    variants: 'tone: neutral, info, success, warning, danger · dotOnly',
    tokens:
      '--color-muted-foreground, --color-primary, --color-success, --color-warning, --color-danger',
    notes:
      'No usa role="status": comunica un estado pasivo. Con dotOnly la etiqueta sigue disponible para tecnologías de asistencia.',
  },
  {
    name: 'badge',
    exportName: 'Badge',
    description: 'Etiqueta compacta para estados y categorías.',
    demo: '#composicion',
    demoLabel: 'Ver composición',
    props: ['variant', 'children'],
    variants: 'variant: neutral, success, warning, danger, primary',
    tokens: '--color-*-soft, --color-*',
    notes: 'No comunica estado solo con color; acompáñalo con texto.',
  },
  {
    name: 'skeleton',
    exportName: 'Skeleton',
    description: 'Bloque de carga con variantes de texto, bloque y círculo.',
    demo: '#composicion',
    demoLabel: 'Ver estados',
    props: ['variant'],
    tokens: '--color-surface-strong',
    notes: 'Es decorativo y queda oculto a tecnologías de asistencia.',
  },
  {
    name: 'spinner',
    exportName: 'Spinner',
    description: 'Indicador de carga con tamaño y etiqueta accesible.',
    demo: '#composicion',
    demoLabel: 'Ver estados',
    props: ['size', 'label'],
    tokens: '--color-primary',
    notes: 'Expone role="status" y respeta prefers-reduced-motion.',
  },
  {
    name: 'card',
    exportName: 'Card',
    description:
      'Superficie con encabezado, contenido y pie; nunca se convierte en botón.',
    demo: '#composicion',
    demoLabel: 'Ver composición',
    props: ['header', 'footer', 'controlSurface', 'clickable'],
    tokens: '--color-surface, --border-radius-lg',
    notes: 'La acción debe ser un enlace o botón real.',
  },
  {
    name: 'tooltip',
    exportName: 'Tooltip',
    description:
      'Descripción contextual flotante para un disparador existente.',
    demo: '#interacciones',
    demoLabel: 'Ver interacciones',
    props: ['content', 'placement', 'delay', 'disabled', 'portalContainer'],
    tokens: '--color-foreground, --z-index-dropdown',
    notes: 'Se asocia con aria-describedby; no sustituye el nombre del botón.',
  },
  {
    name: 'popover',
    exportName: 'Popover',
    description:
      'Panel flotante interactivo con foco inicial, cierre externo y Escape.',
    demo: '#interacciones',
    demoLabel: 'Probar el popover',
    props: [
      'children',
      'content',
      'open',
      'defaultOpen',
      'onOpenChange',
      'placement',
      'label',
      'portalContainer',
    ],
    variants: 'above · below',
    tokens: '--color-surface, --shadow-md, --z-index-dropdown',
    notes:
      'No es modal; Escape cierra solo el popover y devuelve el foco al disparador.',
  },
  {
    name: 'action-menu',
    exportName: 'ActionMenu',
    description:
      'Menú de acciones con foco inicial, flechas, Escape y cierre externo.',
    demo: '#interacciones',
    demoLabel: 'Probar el menú',
    props: [
      'children',
      'items',
      'label',
      'open',
      'defaultOpen',
      'onOpenChange',
      'placement',
      'portalContainer',
    ],
    variants: 'above · below · danger · disabled',
    tokens: '--color-surface, --color-danger, --z-index-dropdown',
    notes:
      'El disparador declara aria-haspopup="menu"; cada acción es un menuitem real.',
  },
  {
    name: 'breadcrumbs',
    exportName: 'Breadcrumbs',
    description:
      'Ruta de navegación con enlaces, separadores decorativos y página actual.',
    demo: '#navegacion',
    demoLabel: 'Ver la ruta',
    props: ['items', 'label', 'className'],
    variants: 'enlaces intermedios · página actual enlazada o texto',
    tokens: '--color-link, --color-muted-foreground, --color-focus',
    notes:
      'El último elemento recibe aria-current="page"; los separadores quedan ocultos a tecnologías de asistencia.',
  },
  {
    name: 'dialog',
    exportName: 'Dialog',
    description:
      'Diálogo nativo con foco contenido, capas, cierre configurable y scroll bloqueado.',
    demo: '#interacciones',
    demoLabel: 'Ver diálogo',
    props: [
      'open',
      'onClose',
      'title',
      'description',
      'footer',
      'dismissible',
      'initialFocusRef',
    ],
    tokens: '--color-overlay, --z-index-modal',
    notes: 'Escape cierra primero la capa superior y después el diálogo.',
  },
  {
    name: 'accordion',
    exportName: 'Accordion',
    description:
      'Secciones expandibles con botón en el encabezado y relaciones ARIA.',
    demo: '#interacciones',
    demoLabel: 'Ver acordeón',
    props: [
      'AccordionItem',
      'AccordionTrigger',
      'AccordionContent',
      'modo simple o múltiple',
    ],
    tokens: '--transition-base, --color-border',
    notes: 'Anima grid y padding; respeta prefers-reduced-motion.',
  },
  {
    name: 'tabs',
    exportName: 'Tabs',
    description:
      'Pestañas con activación automática o manual, panel asociado y navegación por teclado.',
    demo: '#interacciones',
    demoLabel: 'Probar Tabs',
    props: [
      'value',
      'defaultValue',
      'onValueChange',
      'orientation',
      'activationMode',
      'TabsList',
      'TabsTrigger',
      'TabsContent',
    ],
    variants: 'horizontal · vertical · automatic · manual',
    tokens: '--color-border, --color-primary, --color-focus',
    notes:
      'Solo un trigger entra en el orden de Tab; los paneles inactivos quedan ocultos.',
  },
  {
    name: 'select',
    exportName: 'Select',
    description:
      'Select propio con búsqueda local o remota y posicionamiento compartido.',
    demo: '#interacciones',
    demoLabel: 'Ver interacciones',
    props: [
      'options',
      'value',
      'onChange',
      'searchMode',
      'searchBy',
      'listPosition',
      'selectedLabel',
      'isLoading',
      'isError',
      'onRetry',
    ],
    variants:
      'searchMode: none, local, remote · listPosition: auto, above, below',
    tokens: '--color-surface, --z-index-dropdown',
    notes: 'No captura las teclas de edición del campo de búsqueda.',
  },
  {
    name: 'multi-select',
    exportName: 'MultiSelect',
    description:
      'Selección múltiple con etiquetas, búsqueda local y lista accesible multiselección.',
    demo: '#formularios',
    demoLabel: 'Probar MultiSelect',
    props: [
      'label',
      'options',
      'value',
      'defaultValue',
      'onChange',
      'searchMode',
      'searchBy',
      'name',
      'disabled',
      'portalContainer',
    ],
    variants: 'none · local · búsqueda por etiqueta, valor o ambos',
    tokens:
      '--color-control-on-surface, --color-primary-soft, --z-index-dropdown',
    notes:
      'Las etiquetas se quitan con botones propios; el listbox declara aria-multiselectable.',
  },
  {
    name: 'autocomplete-input',
    exportName: 'AutocompleteInput',
    description:
      'Entrada de texto con sugerencias locales o remotas, teclado y estados de carga.',
    demo: '#formularios',
    demoLabel: 'Probar Autocomplete',
    props: [
      'label',
      'options',
      'value',
      'defaultValue',
      'onValueChange',
      'onSelect',
      'mode',
      'isLoading',
      'errorMessage',
      'onRetry',
      'name',
    ],
    variants: 'local · remote · loading · error',
    tokens: '--color-control-on-surface, --color-surface, --z-index-dropdown',
    notes:
      'El texto es libre; elegir una sugerencia actualiza el valor con su etiqueta y emite onSelect.',
  },
  {
    name: 'date-picker',
    exportName: 'DatePicker',
    description:
      'Calendario con fecha seleccionada, límites y encabezado de mes y año configurable.',
    demo: '#formularios',
    demoLabel: 'Abrir DatePicker',
    props: [
      'label',
      'value',
      'defaultValue',
      'onChange',
      'min',
      'max',
      'dropdowns',
      'locale',
      'name',
    ],
    variants: 'both · month · year · none',
    tokens: '--color-primary, --color-surface, --z-index-dropdown',
    notes:
      'Navegar por meses no cambia la fecha elegida; el calendario usa el Select compartido para mes y año.',
  },
  {
    name: 'date-range-picker',
    exportName: 'DateRangePicker',
    description:
      'Selector de rango de fechas con inicio, fin, límites y calendario compartido.',
    demo: '#ejemplo-date-range-picker',
    demoLabel: 'Abrir DateRangePicker',
    props: [
      'label',
      'value',
      'defaultValue',
      'onChange',
      'min',
      'max',
      'dropdowns',
      'locale',
      'name',
    ],
    variants: 'both · month · year · none',
    tokens:
      '--color-primary, --color-primary-soft, --color-surface, --z-index-dropdown',
    notes:
      'El primer clic inicia el rango y el segundo lo completa; si eliges una fecha anterior se invierten los extremos. name genera campos ocultos -start y -end.',
  },
  {
    name: 'otp-input',
    exportName: 'OtpInput',
    description:
      'Código de un solo uso con celdas, autoavance, pegado y soporte de teclado.',
    demo: '#ejemplo-otp-input',
    demoLabel: 'Probar OtpInput',
    props: [
      'label',
      'length',
      'value',
      'defaultValue',
      'onChange',
      'onComplete',
      'mode',
      'controlSize',
      'description',
      'error',
      'disabled',
      'name',
    ],
    variants: 'mode: numeric, text · controlSize: sm, md, lg',
    tokens:
      '--color-control-on-surface, --color-border-strong, --color-control-height-*',
    notes:
      'Cada celda anuncia su posición; pegar un código lo distribuye en orden y name envía el valor en un campo oculto.',
  },
  {
    name: 'file-input',
    exportName: 'FileInput',
    description:
      'Selector de archivos nativo con lista, tamaño, limpieza y validación visual.',
    demo: '#ejemplo-file-input',
    demoLabel: 'Probar FileInput',
    props: [
      'label',
      'accept',
      'multiple',
      'value',
      'defaultValue',
      'onChange',
      'description',
      'error',
      'required',
      'disabled',
      'name',
    ],
    variants: 'single file · multiple files',
    tokens: '--color-control-on-surface, --color-border-strong, --color-danger',
    notes:
      'Envuelve un input file real; la lista permite quitar archivos y name conserva el archivo o los archivos para el envío.',
  },
  {
    name: 'paginator',
    exportName: 'Paginator',
    description:
      'Navegación reutilizable para paginación numérica o por cursor.',
    demo: '#datos',
    demoLabel: 'Ver datos',
    props: [
      'hasPrevious',
      'hasNext',
      'onPrevious',
      'onNext',
      'pageIndex',
      'pageCount',
      'rowCount',
      'isPending',
      'showNavigation',
    ],
    tokens: '--color-surface, --color-border',
    notes: 'Sin totales inventados cuando el modo cursor no los conoce.',
  },
  {
    name: 'data-table',
    exportName: 'DataTable',
    description:
      'Tabla genérica con modos cliente, servidor y cursor, orden, filtros, selección por ID y estados.',
    demo: '#datos',
    demoLabel: 'Ver datos',
    props: [
      'columns',
      'data',
      'mode',
      'loading',
      'emptyMessage',
      'errorMessage',
      'onRetry',
      'pagination',
      'cursor',
      'toolbar',
      'columnVisibility',
      'rowSelection',
      'virtualization',
      'globalFilter',
      'onGlobalFilterChange',
      'sorting',
    ],
    variants: 'mode: client, server, cursor',
    tokens: '--color-surface, --color-border',
    notes:
      'Usa tabla semántica, aria-sort y scroll horizontal contenido. La toolbar admite búsqueda y acciones; la visibilidad de columnas solo afecta la presentación y la selección persiste por ID entre páginas. La virtualización opcional se activa en páginas de cliente grandes sin selección y ofrece Mostrar todas las filas como alternativa accesible.',
    installNote:
      'El comando publicado instala la tabla base de 0.2.2; toolbar, visibilidad de columnas, selección de filas y virtualización se incluirán en la próxima publicación.',
  },
  {
    name: 'sidebar',
    exportName: 'Sidebar',
    description:
      'Navegación lateral adaptable con un único árbol de enlaces y panel desplegable en pantallas estrechas.',
    demo: '#ejemplo-sidebar',
    demoLabel: 'Probar Sidebar',
    props: [
      'navigation',
      'navigationLabel',
      'open',
      'defaultOpen',
      'onOpenChange',
      'openLabel',
      'closeLabel',
    ],
    variants: 'escritorio lateral · móvil en flujo',
    tokens: '--color-surface, --color-border, --color-focus',
    notes:
      'Usa un único nav con etiqueta accesible. En 960 px o menos el botón de menú controla un panel en el flujo; Escape lo cierra y devuelve el foco.',
  },
  {
    name: 'dashboard-layout',
    exportName: 'DashboardLayout',
    description:
      'Plantilla de panel que compone Sidebar y un área de contenido responsive.',
    demo: '#ejemplo-dashboard-layout',
    demoLabel: 'Probar DashboardLayout',
    props: [
      'sidebar',
      'children',
      'as',
      'fullHeight',
      'className',
      'contentClassName',
    ],
    variants: 'panel con Sidebar y contenido principal',
    tokens: '--color-background, --color-surface, --color-border',
    notes:
      'Usa minmax(0, 1fr) para que una tabla ancha haga scroll dentro de su contenedor. as="div" permite incrustarlo sin anidar main.',
  },
  {
    name: 'auth-layout',
    exportName: 'AuthLayout',
    description:
      'Plantilla de acceso con slots de introducción y contenido, adaptable a una o dos columnas.',
    demo: '#ejemplo-auth-layout',
    demoLabel: 'Probar AuthLayout',
    props: [
      'intro',
      'children',
      'as',
      'fullHeight',
      'className',
      'contentClassName',
    ],
    variants: 'con intro a dos columnas · sin intro en una columna',
    tokens: '--color-background, --color-surface, --color-border',
    notes:
      'No incluye formulario ni lógica de sesión. En 960 px o menos apila la introducción sobre el contenido sin ocultar nada.',
  },
]

const layerTitles: Record<string, string> = {
  atoms: 'Átomos',
  molecules: 'Moléculas',
  organisms: 'Organismos',
  templates: 'Plantillas',
}

function importPathFor(declaration: Declaration): string {
  const indexFile = declaration.files.find((file) =>
    file.endsWith('/index.tsx'),
  )
  if (!indexFile) {
    return ''
  }
  return `@/${indexFile.slice('src/'.length).replace(/\/index\.tsx$/, '')}`
}

function dependenciesFor(name: string): {
  local: string[]
  npm: Map<string, string>
} {
  const local = new Set<string>()
  const npm = new Map<string, string>()

  const visit = (current: string) => {
    const declaration = declarationByName.get(current)
    if (!declaration) {
      return
    }
    for (const required of declaration.requires ?? []) {
      if (!local.has(required)) {
        local.add(required)
        visit(required)
      }
    }
    for (const [dependency, version] of Object.entries(
      declaration.dependencies ?? {},
    )) {
      npm.set(dependency, version)
    }
  }

  visit(name)
  return { local: [...local].sort(), npm }
}

const layerOrder = ['atoms', 'molecules', 'organisms', 'templates']

export const componentEntries: ComponentEntry[] = docs.map((doc) => {
  const declaration = declarationByName.get(doc.name)
  const dependencies = dependenciesFor(doc.name)
  return {
    ...doc,
    demo: `#ejemplo-${doc.name}`,
    layer: declaration?.layer ?? 'atoms',
    importPath: declaration ? importPathFor(declaration) : '',
    command: publishedInstallCommand(doc.name),
    published: isPublishedItem(doc.name),
    localDependencies: dependencies.local,
    npmDependencies: [...dependencies.npm.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, version]) => ({ name, version })),
  }
})

export const componentGroups = layerOrder
  .filter((layer) => componentEntries.some((entry) => entry.layer === layer))
  .map((layer) => ({
    layer,
    title: layerTitles[layer] ?? layer,
    items: componentEntries.filter((entry) => entry.layer === layer),
  }))

export const themeEntries: ThemeEntry[] = [
  {
    name: 'theme-clinical',
    title: 'Tema clínico',
    description:
      'Ajusta color, radio y tipografía para productos de salud y servicios.',
    command: publishedInstallCommand('theme-clinical'),
    published: isPublishedItem('theme-clinical'),
    importPath: '@/app/themes/clinical.css',
  },
  {
    name: 'theme-editorial',
    title: 'Tema editorial',
    description:
      'Una marca cálida y de alto contraste para publicaciones y contenido.',
    command: publishedInstallCommand('theme-editorial'),
    published: isPublishedItem('theme-editorial'),
    importPath: '@/app/themes/editorial.css',
  },
]

export const sharedUtilities = [
  'control-surface · superficie compartida por Box, FlexBox y Card',
  'floating-panel · posicionamiento de Select y Tooltip',
  'overlay-layer · capas y portales por marca',
]
