import { describe, expect, it } from 'vitest'
import {
  componentEntries,
  componentGroups,
  sharedUtilities,
  themeEntries,
} from '@/catalog/component-docs'

const declarations = Object.values(
  import.meta.glob('../../registry/items/*.json', {
    eager: true,
    import: 'default',
  }) as Record<string, { name: string }>,
)

describe('catálogo de componentes', () => {
  it('documenta todas las piezas públicas del registro', () => {
    const documented = new Set([
      ...componentEntries.map((entry) => entry.name),
      ...themeEntries.map((entry) => entry.name),
      ...sharedUtilities.map((utility) => utility.split(' · ')[0]),
    ])

    const declaredNames = declarations
      .map((declaration) => declaration.name)
      .sort()
    const documentedNames = [...documented].sort()

    expect(documentedNames).toEqual(declaredNames)
  })

  it('agrupa los componentes por capa y deriva sus comandos', () => {
    expect(componentEntries).toHaveLength(
      declarations.length - themeEntries.length - sharedUtilities.length,
    )
    expect(componentGroups.map((group) => group.layer)).toEqual([
      'atoms',
      'molecules',
      'organisms',
      'templates',
    ])

    for (const entry of componentEntries) {
      if (entry.published) {
        expect(entry.command).toMatch(/^npx @chelalo\/quark-ui@0\.3\.1 add /)
      } else {
        expect(entry.command).toBeNull()
      }
      expect(entry.importPath).toBeTruthy()
      expect(entry.props.length).toBeGreaterThan(0)
    }
  })

  it('publica todas las piezas del catálogo en npm 0.3.1', () => {
    const button = componentEntries.find((entry) => entry.name === 'button')
    const datePicker = componentEntries.find(
      (entry) => entry.name === 'date-picker',
    )
    const statusIndicator = componentEntries.find(
      (entry) => entry.name === 'status-indicator',
    )

    expect(button?.published).toBe(true)
    expect(button?.command).toContain('@0.3.1 add button')
    expect(datePicker?.published).toBe(true)
    expect(datePicker?.command).toContain('@0.3.1 add date-picker')
    expect(statusIndicator?.published).toBe(true)
    expect(statusIndicator?.command).toContain('@0.3.1 add status-indicator')
    expect(themeEntries.every((theme) => theme.published)).toBe(true)
    expect(
      themeEntries.every((theme) => theme.command?.includes('@0.3.1')),
    ).toBe(true)
    for (const entry of componentEntries) {
      expect(entry.published, entry.name).toBe(true)
      expect(entry.command, entry.name).toContain(`@0.3.1 add ${entry.name}`)
    }
  })

  it('documenta las prestaciones nuevas de DataTable en 0.3.0', () => {
    const dataTable = componentEntries.find(
      (entry) => entry.name === 'data-table',
    )
    expect(dataTable?.props).toEqual(
      expect.arrayContaining([
        'toolbar',
        'columnVisibility',
        'rowSelection',
        'virtualization',
      ]),
    )
  })

  it('enlaza cada ficha con su ejemplo directo en la galería', () => {
    for (const entry of componentEntries) {
      expect(entry.demo).toBe(`#ejemplo-${entry.name}`)
    }
  })

  it('incluye las dependencias transitivas declaradas', () => {
    const card = componentEntries.find((entry) => entry.name === 'card')
    expect(card?.localDependencies).toEqual(
      expect.arrayContaining(['flex-box', 'control-surface']),
    )

    const dataTable = componentEntries.find(
      (entry) => entry.name === 'data-table',
    )
    expect(
      dataTable?.npmDependencies.map((dependency) => dependency.name),
    ).toEqual(
      expect.arrayContaining([
        '@tanstack/react-table',
        '@tanstack/react-virtual',
      ]),
    )
    expect(dataTable?.localDependencies).toEqual(
      expect.arrayContaining(['paginator', 'select', 'skeleton']),
    )
  })
})
