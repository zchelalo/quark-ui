import { atomsDocs } from '@/catalog/component-docs-data/atoms-docs'
import { moleculesBDocs } from '@/catalog/component-docs-data/molecules-b-docs'
import { moleculesDocs } from '@/catalog/component-docs-data/molecules-docs'
import { organismsDocs } from '@/catalog/component-docs-data/organisms-docs'
import { templatesDocs } from '@/catalog/component-docs-data/templates-docs'
import type { ComponentDoc } from '@/catalog/component-docs-types'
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
  ...atomsDocs,
  ...moleculesDocs,
  ...moleculesBDocs,
  ...organismsDocs,
  ...templatesDocs,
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
