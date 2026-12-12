import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { assertSafeRelativePath, sha256 } from './fs-utils.js'
import type { Registry, RegistryFile, RegistryItem } from './types.js'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`Registro inválido: ${message}`)
  }
}

function parseFile(value: unknown, context: string): RegistryFile {
  assert(isRecord(value), `${context} no es un archivo.`)

  const { path, content, hash } = value
  assert(typeof path === 'string', `${context} no tiene path.`)
  assert(typeof content === 'string', `${context} no tiene content.`)
  assert(typeof hash === 'string', `${context} no tiene hash.`)
  assertSafeRelativePath(path)
  assert(
    hash === sha256(content),
    `${context} tiene un hash que no coincide con su contenido.`,
  )

  return { path, hash, content }
}

function parseItem(name: string, value: unknown): RegistryItem {
  assert(isRecord(value), `el elemento ${name} no es un objeto.`)
  assert(value.name === name, `el elemento ${name} no coincide con su clave.`)
  assert(typeof value.layer === 'string', `${name} no declara layer.`)
  assert(Array.isArray(value.requires), `${name} no declara requires.`)
  assert(Array.isArray(value.files), `${name} no declara files.`)

  const requires = value.requires.map((entry, index) => {
    assert(typeof entry === 'string', `${name}.requires[${index}] no es texto.`)
    return entry
  })

  assert(isRecord(value.dependencies), `${name} no declara dependencies.`)
  const dependencies: Record<string, string> = {}
  for (const [dependency, version] of Object.entries(value.dependencies)) {
    assert(
      typeof version === 'string',
      `${name}.dependencies.${dependency} no es una versión.`,
    )
    dependencies[dependency] = version
  }

  assert(value.files.length > 0, `${name} no incluye archivos.`)
  const files = value.files.map((file, index) =>
    parseFile(file, `${name}.files[${index}]`),
  )

  return {
    name,
    layer: value.layer,
    requires,
    dependencies,
    files,
  }
}

export function parseRegistry(value: unknown): Registry {
  assert(isRecord(value), 'el documento raíz no es un objeto.')
  assert(value.schemaVersion === 1, 'schemaVersion no es compatible.')
  assert(typeof value.name === 'string', 'falta el nombre del catálogo.')
  assert(typeof value.version === 'string', 'falta la versión del catálogo.')
  assert(isRecord(value.items), 'faltan los elementos del catálogo.')

  const items: Record<string, RegistryItem> = {}
  for (const [name, item] of Object.entries(value.items)) {
    items[name] = parseItem(name, item)
  }

  for (const item of Object.values(items)) {
    for (const required of item.requires) {
      assert(
        Object.hasOwn(items, required),
        `${item.name} requiere un elemento inexistente: ${required}.`,
      )
    }
  }

  const base: Record<string, RegistryFile> = {}
  if (value.base !== undefined) {
    assert(isRecord(value.base), 'base no es un objeto.')
    for (const [key, file] of Object.entries(value.base)) {
      base[key] = parseFile(file, `base.${key}`)
    }
  }

  return {
    schemaVersion: 1,
    name: value.name,
    version: value.version,
    items,
    base,
  }
}

export function loadRegistry(): Registry {
  const registryPath = fileURLToPath(
    new URL('./registry/index.json', import.meta.url),
  )
  let raw: string

  try {
    raw = readFileSync(registryPath, 'utf8')
  } catch {
    throw new Error(
      'No se encontró el registro empaquetado. Ejecuta `pnpm build:registry` antes de usar el CLI.',
    )
  }

  return parseRegistry(JSON.parse(raw) as unknown)
}

export function resolveItems(
  registry: Registry,
  requested: string[],
): RegistryItem[] {
  if (requested.length === 0) {
    throw new Error('Indica al menos un elemento para instalar.')
  }

  const ordered: RegistryItem[] = []
  const state = new Map<string, 'visiting' | 'done'>()
  const trail: string[] = []

  const visit = (name: string) => {
    const item = registry.items[name]
    if (!item) {
      const available = Object.keys(registry.items).sort().join(', ')
      throw new Error(
        `Elemento desconocido: ${name}. Disponibles: ${available}.`,
      )
    }

    const current = state.get(name)
    if (current === 'done') {
      return
    }
    if (current === 'visiting') {
      throw new Error(
        `Ciclo de dependencias: ${[...trail, name].join(' -> ')}.`,
      )
    }

    state.set(name, 'visiting')
    trail.push(name)
    for (const required of item.requires) {
      visit(required)
    }
    trail.pop()
    state.set(name, 'done')
    ordered.push(item)
  }

  for (const name of requested) {
    visit(name)
  }

  return ordered
}
