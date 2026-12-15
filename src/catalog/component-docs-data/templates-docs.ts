import type { ComponentDoc } from '@/catalog/component-docs-types'

export const templatesDocs: ComponentDoc[] = [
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
