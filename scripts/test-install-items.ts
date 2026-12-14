import { spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { basename, join } from 'node:path'
import {
  assert,
  copyFixture,
  createRunner,
  type Step,
  sha256,
  snapshot,
} from './install-utils.js'

interface RegistryFile {
  path: string
  hash: string
}

interface RegistryItem {
  name: string
  requires: string[]
  dependencies: Record<string, string>
  files: RegistryFile[]
}

interface Registry {
  items: Record<string, RegistryItem>
}

export function assertRegistryMatchesDeclarations(
  tarball: string,
  declarationsDir: string,
): string[] {
  const registry = readRegistry(tarball)
  const declared = readdirSync(declarationsDir)
    .filter((entry) => entry.endsWith('.json'))
    .map((entry) => {
      const declaration = JSON.parse(
        readFileSync(join(declarationsDir, entry), 'utf8'),
      ) as { name?: string }
      assert(declaration.name, `${entry} no declara name.`)
      return declaration.name
    })
    .sort()
  const packaged = Object.keys(registry.items).sort()
  const missing = declared.filter((name) => !packaged.includes(name))
  const extra = packaged.filter((name) => !declared.includes(name))
  assert(
    missing.length === 0 && extra.length === 0,
    `El registro empaquetado no coincide con registry/items. Faltan: ${
      missing.join(', ') || 'ninguno'
    }. Sobran: ${extra.join(', ') || 'ninguno'}.`,
  )
  return packaged
}

export interface MatrixItemResult {
  name: string
  status: 'passed' | 'failed'
  consumer: string
  error?: string
}

export interface MatrixOptions {
  stagingDir: string
  tarball: string
  cli: string
  fixtureDir: string
  steps: Step[]
  item?: string
}

const BASE_RUNTIME_DEPENDENCIES = ['react', 'react-dom']
const ALLOWED_MODIFIED = new Set([
  'package.json',
  'package-lock.json',
  'ui-local.lock.json',
])

export function readRegistry(tarball: string): Registry {
  const result = spawnSync(
    'tar',
    ['-xOf', tarball, 'package/dist/registry/index.json'],
    { encoding: 'utf8' },
  )
  assert(
    result.status === 0,
    `No se pudo leer el registro del tarball: ${result.stderr ?? ''}`,
  )
  return JSON.parse(result.stdout) as Registry
}

function itemClosure(registry: Registry, name: string): RegistryItem[] {
  const ordered: RegistryItem[] = []
  const visiting = new Set<string>()
  const done = new Set<string>()

  const visit = (current: string) => {
    if (done.has(current)) {
      return
    }
    const item = registry.items[current]
    assert(item, `El registro no contiene ${current}.`)
    assert(!visiting.has(current), `Ciclo de dependencias en ${current}.`)

    visiting.add(current)
    for (const required of item.requires) {
      visit(required)
    }
    visiting.delete(current)
    done.add(current)
    ordered.push(item)
  }

  visit(name)
  return ordered
}

function expectedFiles(items: RegistryItem[]): Map<string, string> {
  const files = new Map<string, string>()
  for (const item of items) {
    for (const file of item.files) {
      const previous = files.get(file.path)
      assert(
        previous === undefined || previous === file.hash,
        `Hashes contradictorios para ${file.path}.`,
      )
      files.set(file.path, file.hash)
    }
  }
  return files
}

function expectedDependencies(items: RegistryItem[]): string[] {
  const dependencies = new Set<string>()
  for (const item of items) {
    for (const dependency of Object.keys(item.dependencies)) {
      dependencies.add(dependency)
    }
  }
  return [...dependencies].sort()
}

function copyTemplate(base: string, destination: string): void {
  cpSync(base, destination, {
    recursive: true,
    filter: (source) => {
      const name = basename(source)
      return !['node_modules', 'dist'].includes(name)
    },
  })
}

function writeApp(consumer: string, files: string[]): void {
  const imports = files
    .filter((file) => file.startsWith('src/'))
    .map((file) => `import '@/${file.slice('src/'.length)}'`)
    .join('\n')

  writeFileSync(
    join(consumer, 'src/App.tsx'),
    `${imports}

export function App() {
  return <main />
}
`,
  )
  writeFileSync(
    join(consumer, 'src/main.tsx'),
    `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/app/tokens.css'
import { App } from '@/App'

const container = document.getElementById('root')

if (!container) {
  throw new Error('Falta #root.')
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`,
  )
}

function verifyItem(options: MatrixOptions, name: string, base: string): void {
  const run = createRunner(options.stagingDir, options.steps)
  const consumer = join(options.stagingDir, 'items', name)
  let stage = 'preparar'

  try {
    copyTemplate(base, consumer)
    stage = 'instalar dependencias base'
    run(
      'npm',
      ['ci', '--prefer-offline', '--no-audit', '--no-fund', '--loglevel=error'],
      { cwd: consumer },
    )

    stage = 'init'
    run(options.cli, ['init', '--cwd', consumer])
    const afterInit = snapshot(consumer)

    stage = 'add'
    run(options.cli, ['add', name, '--cwd', consumer])
    const afterAdd = snapshot(consumer)

    stage = 'verificar archivos'
    const registry = readRegistry(options.tarball)
    const items = itemClosure(registry, name)
    const files = expectedFiles(items)
    const dependencies = expectedDependencies(items)

    const created = Object.keys(afterAdd).filter((file) => !(file in afterInit))
    const modified = Object.keys(afterAdd).filter(
      (file) => file in afterInit && afterInit[file] !== afterAdd[file],
    )
    const deleted = Object.keys(afterInit).filter((file) => !(file in afterAdd))

    assert(
      deleted.length === 0,
      `Se eliminaron archivos: ${deleted.join(', ')}.`,
    )
    assert(
      created.includes('ui-local.lock.json'),
      'add no escribió ui-local.lock.json.',
    )
    const unexpected = created.filter(
      (file) => file !== 'ui-local.lock.json' && !files.has(file),
    )
    assert(
      unexpected.length === 0,
      `add creó archivos no declarados: ${unexpected.join(', ')}.`,
    )
    const missing = [...files.keys()].filter((file) => !created.includes(file))
    assert(
      missing.length === 0,
      `add no creó archivos declarados: ${missing.join(', ')}.`,
    )
    const unexpectedModified = modified.filter(
      (file) => !ALLOWED_MODIFIED.has(file),
    )
    assert(
      unexpectedModified.length === 0,
      `add modificó archivos no esperados: ${unexpectedModified.join(', ')}.`,
    )

    for (const [file, hash] of files) {
      assert(existsSync(join(consumer, file)), `Falta ${file}.`)
      assert(
        sha256(readFileSync(join(consumer, file))) === hash,
        `El hash de ${file} no coincide con el registro.`,
      )
    }

    stage = 'verificar dependencias'
    const packageJson = JSON.parse(
      readFileSync(join(consumer, 'package.json'), 'utf8'),
    ) as { dependencies?: Record<string, string> }
    const runtime = Object.keys(packageJson.dependencies ?? {}).sort()
    const expectedRuntime = [
      ...BASE_RUNTIME_DEPENDENCIES,
      ...dependencies,
    ].sort()
    assert(
      JSON.stringify(runtime) === JSON.stringify(expectedRuntime),
      `Dependencias inesperadas: ${runtime.join(', ')}; esperadas: ${expectedRuntime.join(', ')}.`,
    )
    for (const dependency of dependencies) {
      assert(
        existsSync(join(consumer, 'node_modules', dependency)),
        `No se instaló ${dependency}.`,
      )
    }

    stage = 'segunda instalación'
    const beforeSecond = snapshot(consumer)
    run(options.cli, ['add', name, '--cwd', consumer])
    assert(
      JSON.stringify(beforeSecond) === JSON.stringify(snapshot(consumer)),
      'La segunda instalación modificó archivos.',
    )

    stage = 'build'
    writeApp(consumer, [...files.keys()])
    run('npm', ['run', 'build'], { cwd: consumer })
    assert(
      existsSync(join(consumer, 'dist/index.html')),
      'El build no produjo dist/index.html.',
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(
      `Ítem ${name} falló en "${stage}" (${consumer}): ${message}`,
    )
  }
}

export function runInstallMatrix(options: MatrixOptions): MatrixItemResult[] {
  const registry = readRegistry(options.tarball)
  const names = options.item
    ? [options.item]
    : Object.keys(registry.items).sort()

  if (options.item) {
    assert(
      registry.items[options.item] !== undefined,
      `El registro no contiene ${options.item}. Disponibles: ${Object.keys(
        registry.items,
      )
        .sort()
        .join(', ')}.`,
    )
  }

  const itemsDir = join(options.stagingDir, 'items')
  mkdirSync(itemsDir, { recursive: true })
  const base = join(itemsDir, '_base')
  const run = createRunner(options.stagingDir, options.steps)
  copyFixture(options.fixtureDir, base)
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {
    cwd: base,
  })

  const results: MatrixItemResult[] = []
  const resultsPath = join(options.stagingDir, 'items-summary.json')

  for (const name of names) {
    const consumer = join(itemsDir, name)
    try {
      verifyItem(options, name, base)
      results.push({ name, status: 'passed', consumer })
    } catch (error) {
      results.push({
        name,
        status: 'failed',
        consumer,
        error: error instanceof Error ? error.message : String(error),
      })
      writeFileSync(resultsPath, `${JSON.stringify(results, null, 2)}\n`)
      throw error
    }
    writeFileSync(resultsPath, `${JSON.stringify(results, null, 2)}\n`)
  }

  return results
}
