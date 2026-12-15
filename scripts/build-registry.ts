import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import {
  fail,
  type ItemDeclaration,
  outputDir,
  type RegistryFile,
  type RegistryItem,
  rootDir,
  sha256,
  srcDir,
} from './registry-config.js'
import {
  collectClosure,
  loadFileContent,
  readDeclarations,
  validateDeclarations,
  validateImports,
} from './registry-validation.js'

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

export function buildItem(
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

export function main(): void {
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

export function validateSharedFiles(items: Record<string, RegistryItem>): void {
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
