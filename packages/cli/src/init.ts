import {
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { readTextFile, toPosixPath } from './fs-utils.js'
import { configExists, readConfig, writeConfig } from './project.js'
import { CONFIG_FILENAME, SCHEMA_VERSION, type UiLocalConfig } from './types.js'

export type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun'

export interface InitResult {
  errors: string[]
  warnings: string[]
  created: string[]
  updated: string[]
  unchanged: string[]
}

interface PackageJsonShape {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

const TS_ALIAS_SNIPPET = `"compilerOptions": {
  "baseUrl": ".",
  "paths": { "@/*": ["./src/*"] }
}`

const VITE_ALIAS_SNIPPET = `import { fileURLToPath, URL } from 'node:url'

resolve: {
  alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
}`

export function detectPackageManager(appDir: string): PackageManager {
  let directory = resolve(appDir)

  while (true) {
    if (existsSync(join(directory, 'pnpm-lock.yaml'))) {
      return 'pnpm'
    }
    if (existsSync(join(directory, 'yarn.lock'))) {
      return 'yarn'
    }
    if (
      existsSync(join(directory, 'bun.lockb')) ||
      existsSync(join(directory, 'bun.lock'))
    ) {
      return 'bun'
    }

    const parent = dirname(directory)
    if (parent === directory) {
      return 'npm'
    }
    directory = parent
  }
}

export function initProject(appDir: string, baseTokens: string): InitResult {
  const result: InitResult = {
    errors: [],
    warnings: [],
    created: [],
    updated: [],
    unchanged: [],
  }

  const packageJsonRaw = readTextFile(join(appDir, 'package.json'))
  if (packageJsonRaw === null) {
    result.errors.push(
      'No existe package.json en la aplicación. Ejecuta init desde la raíz del proyecto o usa --cwd.',
    )
    return result
  }

  let packageJson: PackageJsonShape
  try {
    packageJson = JSON.parse(packageJsonRaw) as PackageJsonShape
  } catch {
    result.errors.push('package.json no contiene JSON válido.')
    return result
  }

  const installed = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  }

  for (const dependency of ['react', 'react-dom', 'vite', 'typescript']) {
    if (!installed[dependency]) {
      result.warnings.push(
        `No se encontró ${dependency} en package.json. Instálalo antes de compilar los componentes.`,
      )
    }
  }

  const srcDir = 'src'
  const srcPath = join(appDir, srcDir)
  if (!existsSync(srcPath) || !statSync(srcPath).isDirectory()) {
    result.errors.push(
      `No existe ${srcDir}/. Esta versión espera la estructura de una app Vite con el alias @/.`,
    )
    return result
  }

  const tsconfigs = findTsconfigs(appDir)
  if (tsconfigs.length === 0) {
    result.errors.push(
      `No se encontró tsconfig.json. Añade el alias antes de continuar:\n${TS_ALIAS_SNIPPET}`,
    )
    return result
  }

  const aliasFiles = tsconfigs.filter((file) => hasAlias(file))
  if (aliasFiles.length === 0) {
    const names = tsconfigs
      .map((file) => toPosixPath(relative(appDir, file)))
      .join(', ')
    result.errors.push(
      `El alias @/ no está configurado en TypeScript (${names}). Añade:\n${TS_ALIAS_SNIPPET}`,
    )
    return result
  }

  if (!hasViteAlias(appDir)) {
    result.warnings.push(
      `No se detectó el alias @/ en la configuración de Vite. Añade:\n${VITE_ALIAS_SNIPPET}`,
    )
  }

  const tokensFile = `${srcDir}/app/tokens.css`
  const tokensPath = join(appDir, tokensFile)
  const tokensDir = dirname(tokensPath)

  if (!existsSync(tokensPath)) {
    mkdirSync(tokensDir, { recursive: true })
    writeFileSync(tokensPath, baseTokens)
    result.created.push(tokensFile)
    result.warnings.push(
      `Importa el tema una sola vez en tu entrada:\n  import '@/app/tokens.css'`,
    )
  } else {
    const existingTokens = readTextFile(tokensPath) ?? ''
    const declarations = collectDeclarations(baseTokens)
    const existingNames = new Set(
      collectDeclarations(existingTokens).map(([name]) => name),
    )
    const missing = declarations.filter(([name]) => !existingNames.has(name))

    if (missing.length === 0) {
      result.unchanged.push(tokensFile)
    } else {
      const supplementalPath = join(tokensDir, 'tokens.quark-ui.css')
      const supplementalRelative = toPosixPath(
        relative(appDir, supplementalPath),
      )
      const snippet = buildSupplementalTokens(missing)
      const previous = readTextFile(supplementalPath)

      if (previous === null) {
        writeFileSync(supplementalPath, snippet)
        result.created.push(supplementalRelative)
      } else if (previous === snippet) {
        result.unchanged.push(supplementalRelative)
      } else {
        result.warnings.push(
          `${supplementalRelative} ya existe con contenido distinto; no se sobrescribió.`,
        )
      }

      result.warnings.push(
        `Faltan ${missing.length} variables base en ${tokensFile}. ` +
          `Importa '${supplementalRelative}' después de tus tokens.`,
      )
    }

    const sourceFiles = findFiles(appDir, srcDir)
    const baseImporters = sourceFiles.filter((file) =>
      /['"][^'"]*tokens\.css['"]/.test(readTextFile(file) ?? ''),
    )
    const supplementalImporters = sourceFiles.filter((file) =>
      /['"][^'"]*tokens\.quark-ui\.css['"]/.test(readTextFile(file) ?? ''),
    )
    const supplementalExists = existsSync(
      join(tokensDir, 'tokens.quark-ui.css'),
    )

    if (baseImporters.length === 0) {
      result.warnings.push(
        `No se encontró un import de tokens.css. Añade en tu entrada:\n  import '@/app/tokens.css'`,
      )
    } else if (baseImporters.length > 1) {
      result.warnings.push(
        'tokens.css se importa en varios archivos. Mantén un único import base para evitar duplicados.',
      )
    }

    if (supplementalExists && supplementalImporters.length === 0) {
      result.warnings.push(
        "tokens.quark-ui.css existe pero no se importa. Añade import '@/app/tokens.quark-ui.css' después de tus tokens base.",
      )
    } else if (supplementalImporters.length > 1) {
      result.warnings.push(
        'tokens.quark-ui.css se importa en varios archivos. Mantén un único import.',
      )
    }
  }

  const desiredConfig: UiLocalConfig = {
    schemaVersion: SCHEMA_VERSION,
    srcDir,
    alias: '@',
    tokensFile,
  }

  if (!configExists(appDir)) {
    writeConfig(appDir, desiredConfig)
    result.created.push(CONFIG_FILENAME)
  } else {
    readConfig(appDir)
    result.unchanged.push(CONFIG_FILENAME)
  }

  return result
}

export function findTsconfigs(appDir: string): string[] {
  const rootConfig = join(appDir, 'tsconfig.json')
  if (!existsSync(rootConfig)) {
    return []
  }

  const queue = [rootConfig]
  const seen = new Set<string>()

  while (queue.length > 0) {
    const file = queue.shift()
    if (file === undefined || seen.has(file)) {
      continue
    }
    seen.add(file)

    const raw = readTextFile(file)
    if (raw === null) {
      continue
    }

    let parsed: { references?: unknown }
    try {
      parsed = JSON.parse(stripJsonComments(raw)) as { references?: unknown }
    } catch {
      continue
    }

    if (!Array.isArray(parsed.references)) {
      continue
    }

    for (const reference of parsed.references) {
      if (
        typeof reference !== 'object' ||
        reference === null ||
        typeof (reference as { path?: unknown }).path !== 'string'
      ) {
        continue
      }

      const referencePath = join(
        dirname(file),
        (reference as { path: string }).path,
      )
      const candidate = referencePath.endsWith('.json')
        ? referencePath
        : join(referencePath, 'tsconfig.json')

      if (existsSync(candidate)) {
        queue.push(candidate)
      }
    }
  }

  return [...seen]
}

export function hasAlias(tsconfigPath: string): boolean {
  const raw = readTextFile(tsconfigPath)
  if (raw === null) {
    return false
  }

  let parsed: {
    compilerOptions?: { paths?: Record<string, unknown> }
  }
  try {
    parsed = JSON.parse(stripJsonComments(raw)) as typeof parsed
  } catch {
    return false
  }

  const paths = parsed.compilerOptions?.paths
  if (!paths) {
    return false
  }

  const value = paths['@/*']
  const candidates = Array.isArray(value) ? value : [value]

  return candidates.some((candidate) => {
    if (typeof candidate !== 'string') {
      return false
    }
    const normalized = candidate
      .replaceAll('\\', '/')
      .replace(/^\.\//, '')
      .replace(/\/+$/, '')
    return normalized === 'src/*' && !normalized.includes('..')
  })
}

export function hasViteAlias(appDir: string): boolean {
  const candidates = [
    'vite.config.ts',
    'vite.config.mts',
    'vite.config.js',
    'vite.config.mjs',
  ]

  for (const candidate of candidates) {
    const raw = readTextFile(join(appDir, candidate))
    if (raw === null) {
      continue
    }

    const aliasIndex = raw.search(/['"]@['"]\s*:/)
    if (aliasIndex === -1) {
      return false
    }

    return raw.slice(aliasIndex, aliasIndex + 400).includes('src')
  }

  return false
}

export function collectDeclarations(css: string): [string, string][] {
  const declarations = new Map<string, string>()
  const pattern = /(--[\w-]+)\s*:\s*([^;]+);/g

  for (const match of css.matchAll(pattern)) {
    const name = match[1]
    const value = match[2]
    if (name && value && !declarations.has(name)) {
      declarations.set(name, value.replace(/\s+/g, ' ').trim())
    }
  }

  return [...declarations.entries()]
}

function buildSupplementalTokens(declarations: [string, string][]): string {
  const body = declarations
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n')

  return `/*
 * Variables de quark-ui que faltan en los tokens de la aplicación.
 * Impórtalo después de tus tokens base.
 */
:root {
${body}
}
`
}

function findFiles(appDir: string, entry: string): string[] {
  const files: string[] = []
  const ignored = new Set(['node_modules', 'dist', 'build', '.git', 'coverage'])

  const walk = (directory: string) => {
    for (const entryName of readdirSync(directory, { withFileTypes: true })) {
      if (ignored.has(entryName.name)) {
        continue
      }

      const fullPath = join(directory, entryName.name)

      if (entryName.isDirectory()) {
        walk(fullPath)
        continue
      }

      if (
        entryName.isFile() &&
        /\.(?:css|ts|tsx|js|jsx|mts|mjs)$/.test(entryName.name)
      ) {
        files.push(fullPath)
      }
    }
  }

  walk(join(appDir, entry))
  return files
}

function stripJsonComments(text: string): string {
  let result = ''
  let inString = false
  let inLineComment = false
  let inBlockComment = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index)
    const next = text.charAt(index + 1)

    if (inLineComment) {
      if (char === '\n') {
        inLineComment = false
        result += char
      }
      continue
    }

    if (inBlockComment) {
      if (char === '*' && next === '/') {
        inBlockComment = false
        index += 1
      }
      continue
    }

    if (inString) {
      result += char
      if (char === '\\') {
        result += text.charAt(index + 1)
        index += 1
        continue
      }
      if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
      result += char
      continue
    }

    if (char === '/' && next === '/') {
      inLineComment = true
      index += 1
      continue
    }

    if (char === '/' && next === '*') {
      inBlockComment = true
      index += 1
      continue
    }

    result += char
  }

  return result.replace(/,\s*([}\]])/g, '$1')
}
