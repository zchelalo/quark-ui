import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

interface ItemDeclaration {
  name: string
  layer: string
  files: string[]
  requires?: string[]
  dependencies?: Record<string, string>
}

interface RegistryFile {
  path: string
  hash: string
  content: string
}

interface RegistryItem {
  name: string
  layer: string
  requires: string[]
  dependencies: Record<string, string>
  files: RegistryFile[]
}

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = join(rootDir, 'src')
const declarationsDir = join(rootDir, 'registry/items')
const outputDir = join(rootDir, 'packages/cli/dist/registry')
const packageJson = JSON.parse(
  readFileSync(join(rootDir, 'package.json'), 'utf8'),
) as { version: string }
const cliPackageJson = JSON.parse(
  readFileSync(join(rootDir, 'packages/cli/package.json'), 'utf8'),
) as { name: string; version: string }

if (packageJson.version !== cliPackageJson.version) {
  fail(
    `la versión raíz (${packageJson.version}) y la del CLI (${cliPackageJson.version}) no coinciden.`,
  )
}

const allowedBareImports = new Set(['react', 'react-dom', 'react/jsx-runtime'])

const forbiddenArtifactPatterns: { label: string; pattern: RegExp }[] = [
  { label: 'una ruta absoluta del equipo', pattern: /\/home\// },
  { label: 'el documento de planificación', pattern: /plan-ui-local/i },
  { label: 'el nombre de un producto de referencia', pattern: /neuraclinic/i },
  { label: 'el nombre de un producto de referencia', pattern: /comledge/i },
]

function toPosix(path: string): string {
  return path.split(sep).join('/')
}

function sha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex')
}

function fail(message: string): never {
  throw new Error(`[registry] ${message}`)
}

function readDeclarations(): ItemDeclaration[] {
  if (!existsSync(declarationsDir)) {
    fail('no existe registry/items/.')
  }

  return readdirSync(declarationsDir)
    .filter((entry) => entry.endsWith('.json'))
    .sort()
    .map((entry) => {
      const path = join(declarationsDir, entry)
      const declaration = JSON.parse(
        readFileSync(path, 'utf8'),
      ) as ItemDeclaration

      if (!declaration.name) {
        fail(`${entry} no declara name.`)
      }

      if (!declaration.layer) {
        fail(`${declaration.name} no declara layer.`)
      }

      if (!Array.isArray(declaration.files) || declaration.files.length === 0) {
        fail(`${declaration.name} no declara archivos.`)
      }

      return declaration
    })
}

function validateDeclarations(declarations: ItemDeclaration[]): void {
  const names = new Set<string>()

  for (const declaration of declarations) {
    if (names.has(declaration.name)) {
      fail(`nombre duplicado: ${declaration.name}.`)
    }
    names.add(declaration.name)
  }

  for (const declaration of declarations) {
    for (const required of declaration.requires ?? []) {
      if (!names.has(required)) {
        fail(
          `${declaration.name} requiere un elemento inexistente: ${required}.`,
        )
      }
    }

    if (new Set(declaration.files).size !== declaration.files.length) {
      fail(`${declaration.name} repite archivos en su lista.`)
    }

    for (const [dependency, version] of Object.entries(
      declaration.dependencies ?? {},
    )) {
      if (allowedBareImports.has(dependency)) {
        fail(
          `${declaration.name} no debe declarar ${dependency}; lo aporta la app.`,
        )
      }
      if (!/^[~^]?\d+\.\d+\.\d+/.test(version)) {
        fail(
          `${declaration.name}.dependencies.${dependency} no es una versión válida.`,
        )
      }
    }
  }

  const visiting = new Set<string>()
  const done = new Set<string>()
  const byName = new Map(declarations.map((item) => [item.name, item]))

  const visit = (name: string, trail: string[]) => {
    if (done.has(name)) {
      return
    }
    if (visiting.has(name)) {
      fail(`ciclo de dependencias: ${[...trail, name].join(' -> ')}.`)
    }

    const item = byName.get(name)
    if (!item) {
      fail(`elemento inexistente durante el recorrido: ${name}.`)
    }

    visiting.add(name)
    for (const required of item.requires ?? []) {
      visit(required, [...trail, name])
    }
    visiting.delete(name)
    done.add(name)
  }

  for (const declaration of declarations) {
    visit(declaration.name, [])
  }
}

function resolveAliasImport(specifier: string): string[] {
  const base = join(srcDir, specifier.slice(2))
  const relativeBase = toPosix(relative(rootDir, base))

  return [
    relativeBase,
    `${relativeBase}.ts`,
    `${relativeBase}.tsx`,
    `${relativeBase}.css`,
    `${relativeBase}/index.ts`,
    `${relativeBase}/index.tsx`,
  ]
}

function loadFileContent(path: string): string {
  if (!existsSync(path)) {
    fail(`falta el archivo ${toPosix(relative(rootDir, path))}.`)
  }

  const content = readFileSync(path, 'utf8')

  for (const rule of forbiddenArtifactPatterns) {
    if (rule.pattern.test(content)) {
      fail(
        `${toPosix(relative(rootDir, path))} contiene ${rule.label}; no debe distribuirse.`,
      )
    }
  }

  return content
}

function collectClosure(
  declaration: ItemDeclaration,
  byName: Map<string, ItemDeclaration>,
): { files: Set<string>; dependencies: Set<string> } {
  const files = new Set<string>()
  const dependencies = new Set<string>()

  const visit = (name: string) => {
    const item = byName.get(name)
    if (!item) {
      fail(`elemento inexistente en el cierre: ${name}.`)
    }

    for (const file of item.files) {
      files.add(file)
    }

    for (const dependency of Object.keys(item.dependencies ?? {})) {
      dependencies.add(dependency)
    }

    for (const required of item.requires ?? []) {
      visit(required)
    }
  }

  visit(declaration.name)
  return { files, dependencies }
}

function validateImports(
  declaration: ItemDeclaration,
  content: string,
  closureFiles: Set<string>,
  closureDependencies: Set<string>,
): void {
  const importPattern = /(?:from\s*|import\s*)(['"])([^'"]+)\1/g

  for (const match of content.matchAll(importPattern)) {
    const specifier = match[2]
    if (!specifier) {
      continue
    }

    if (specifier.startsWith('@/')) {
      const candidates = resolveAliasImport(specifier)
      const resolved = candidates.find((candidate) =>
        closureFiles.has(candidate),
      )

      if (!resolved) {
        fail(
          `${declaration.name} importa ${specifier}, pero ningún archivo del cierre lo satisface.`,
        )
      }

      if (!existsSync(join(rootDir, resolved))) {
        fail(
          `${declaration.name} importa ${specifier}, pero ${resolved} no existe.`,
        )
      }

      continue
    }

    if (specifier.startsWith('.')) {
      fail(
        `${declaration.name} usa un import relativo (${specifier}); usa el alias @/.`,
      )
    }

    const declaredDependency = [...closureDependencies].some(
      (dependency) =>
        specifier === dependency || specifier.startsWith(`${dependency}/`),
    )

    if (!allowedBareImports.has(specifier) && !declaredDependency) {
      fail(
        `${declaration.name} importa ${specifier}; declara esa dependencia o usa un archivo local.`,
      )
    }
  }

  const cssImportPattern = /@import\s+(?:url\()?['"]?([^'")\s]+)/g
  for (const match of content.matchAll(cssImportPattern)) {
    const specifier = match[1]
    if (!specifier) {
      continue
    }
    if (
      specifier.startsWith('http://') ||
      specifier.startsWith('https://') ||
      specifier.startsWith('//')
    ) {
      fail(`${declaration.name} importa CSS remoto (${specifier}).`)
    }
  }

  const urlPattern = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g
  for (const match of content.matchAll(urlPattern)) {
    const specifier = match[1]
    if (!specifier || specifier.startsWith('data:')) {
      continue
    }
    if (
      specifier.startsWith('http://') ||
      specifier.startsWith('https://') ||
      specifier.startsWith('//')
    ) {
      fail(`${declaration.name} referencia un recurso remoto (${specifier}).`)
    }
  }
}

function buildItem(
  declaration: ItemDeclaration,
  byName: Map<string, ItemDeclaration>,
): RegistryItem {
  const closure = collectClosure(declaration, byName)
  const files: RegistryFile[] = []

  for (const filePath of declaration.files) {
    if (
      !filePath.startsWith('src/') ||
      filePath.includes('..') ||
      filePath.startsWith('/')
    ) {
      fail(`${declaration.name} declara una ruta no permitida: ${filePath}.`)
    }

    const absolutePath = join(rootDir, filePath)
    if (!existsSync(absolutePath) || !statSync(absolutePath).isFile()) {
      fail(`${declaration.name} declara un archivo inexistente: ${filePath}.`)
    }

    const content = loadFileContent(absolutePath)
    validateImports(declaration, content, closure.files, closure.dependencies)
    files.push({ path: filePath, hash: sha256(content), content })
  }

  files.sort((a, b) => a.path.localeCompare(b.path))

  const requires = [...new Set(declaration.requires ?? [])].sort()
  const dependencies = Object.fromEntries(
    Object.entries(declaration.dependencies ?? {}).sort(([a], [b]) =>
      a.localeCompare(b),
    ),
  )

  return {
    name: declaration.name,
    layer: declaration.layer,
    requires,
    dependencies,
    files,
  }
}

function main(): void {
  const declarations = readDeclarations()
  validateDeclarations(declarations)

  const byName = new Map(
    declarations.map((declaration) => [declaration.name, declaration]),
  )

  const items: Record<string, RegistryItem> = {}
  for (const declaration of [...declarations].sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    items[declaration.name] = buildItem(declaration, byName)
  }

  validateSharedFiles(items)

  const tokensContent = loadFileContent(join(srcDir, 'app/tokens.css'))
  const tokensFile: RegistryFile = {
    path: 'src/app/tokens.css',
    hash: sha256(tokensContent),
    content: tokensContent,
  }

  const registry = {
    schemaVersion: 1,
    name: cliPackageJson.name,
    version: cliPackageJson.version,
    items,
    base: {
      tokens: tokensFile,
    },
  }

  rmSync(outputDir, { recursive: true, force: true })
  mkdirSync(join(outputDir, 'items'), { recursive: true })
  mkdirSync(join(outputDir, 'base'), { recursive: true })

  writeFileSync(
    join(outputDir, 'index.json'),
    `${JSON.stringify(registry, null, 2)}\n`,
  )

  for (const item of Object.values(items)) {
    writeFileSync(
      join(outputDir, 'items', `${item.name}.json`),
      `${JSON.stringify(item, null, 2)}\n`,
    )
  }

  writeFileSync(join(outputDir, 'base/tokens.css'), tokensContent)

  const uniqueFiles = new Set(
    Object.values(items).flatMap((item) => item.files.map((file) => file.path)),
  )

  process.stdout.write(
    `Registro generado: ${Object.keys(items).length} elementos, ` +
      `${uniqueFiles.size} archivos únicos, versión ${cliPackageJson.version}.\n`,
  )
}

function validateSharedFiles(items: Record<string, RegistryItem>): void {
  const contentByPath = new Map<string, string>()

  for (const item of Object.values(items)) {
    for (const file of item.files) {
      const previous = contentByPath.get(file.path)
      if (previous !== undefined && previous !== file.content) {
        fail(`${file.path} se comparte entre elementos con contenido distinto.`)
      }
      contentByPath.set(file.path, file.content)
    }
  }
}

main()
