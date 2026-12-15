import type { ComponentDoc } from '@/catalog/component-docs-types'

export const organismsDocs: ComponentDoc[] = [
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
]
