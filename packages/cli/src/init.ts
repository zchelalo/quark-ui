import {
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { findTsconfigs, hasAlias } from './app-config.js'
import {
  assertNoSymlinkEscape,
  readTextFile,
  resolveWithin,
  toPosixPath,
} from './fs-utils.js'
import { configExists, readConfig, withOperationLock } from './project.js'
import { type FileChange, planTokenImports } from './setup.js'
import { planTsconfigAlias, TS_ALIAS_SNIPPET } from './tsconfig-setup.js'
import { CONFIG_FILENAME, SCHEMA_VERSION, type UiLocalConfig } from './types.js'
import { diagnoseTypography } from './typography.js'
import {
  inspectViteAlias,
  planViteAlias,
  viteAliasSnippet,
} from './vite-config.js'

export type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun'

export interface InitOptions {
  configure?: boolean
  dryRun?: boolean
  typography?: string
}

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

interface TokenPlan {
  changes: FileChange[]
  needsSupplemental: boolean
  created: string[]
  unchanged: string[]
  warnings: string[]
}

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

export function initProject(
  appDir: string,
  baseTokens: string,
  options: InitOptions = {},
): InitResult {
  const configure = options.configure === true
  const dryRun = options.dryRun === true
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

  const changes: FileChange[] = []

  if (configure) {
    for (const plan of [
      planTsconfigAlias(appDir, srcDir),
      planViteAlias(appDir, srcDir),
    ]) {
      changes.push(...plan.changes)
      result.errors.push(...plan.errors)
      result.warnings.push(...plan.warnings)
      result.unchanged.push(...plan.unchanged)
    }
  } else {
    result.errors.push(...checkAliasManually(appDir))
    if (inspectViteAlias(appDir, srcDir).status !== 'ok') {
      result.warnings.push(
        `No se detectó el alias @/ en la configuración de Vite. Añade:\n${viteAliasSnippet(srcDir)}`,
      )
    }
  }

  if (result.errors.length > 0) {
    return result
  }

  const tokens = planTokens(appDir, srcDir, baseTokens, configure)
  changes.push(...tokens.changes)
  result.created.push(...tokens.created)
  result.unchanged.push(...tokens.unchanged)
  result.warnings.push(...tokens.warnings)
  result.warnings.push(...checkTypography(appDir, srcDir, options.typography))

  if (configure) {
    const imports = planTokenImports(appDir, srcDir, tokens.needsSupplemental)
    changes.push(...imports.changes)
    result.errors.push(...imports.errors)
    result.warnings.push(...imports.warnings)
    result.unchanged.push(...imports.unchanged)
  }

  if (result.errors.length > 0) {
    return result
  }

  const desiredConfig: UiLocalConfig = {
    schemaVersion: SCHEMA_VERSION,
    srcDir,
    alias: '@',
    tokensFile: `${srcDir}/app/tokens.css`,
  }

  if (!configExists(appDir)) {
    changes.push({
      path: CONFIG_FILENAME,
      content: `${JSON.stringify(desiredConfig, null, 2)}\n`,
      previous: null,
      label: 'configuración',
    })
    result.created.push(CONFIG_FILENAME)
  } else {
    readConfig(appDir)
    result.unchanged.push(CONFIG_FILENAME)
  }

  result.created.push(
    ...changes
      .filter((change) => change.previous === null)
      .map((change) => change.path)
      .filter((path) => !result.created.includes(path)),
  )
  result.updated.push(
    ...changes
      .filter((change) => change.previous !== null)
      .map((change) => change.path),
  )
  result.unchanged = [...new Set(result.unchanged)]

  if (dryRun) {
    return result
  }

  withOperationLock(appDir, () => applyChanges(appDir, changes))
  return result
}

function checkAliasManually(appDir: string): string[] {
  const tsconfigs = findTsconfigs(appDir)
  if (tsconfigs.length === 0) {
    return [
      `No se encontró tsconfig.json. Añade el alias antes de continuar:\n${TS_ALIAS_SNIPPET}`,
    ]
  }

  if (tsconfigs.some((file) => hasAlias(file))) {
    return []
  }

  const names = tsconfigs
    .map((file) => toPosixPath(relative(appDir, file)))
    .join(', ')
  return [
    `El alias @/ no está configurado en TypeScript (${names}). Añade:\n${TS_ALIAS_SNIPPET}`,
  ]
}

function planTokens(
  appDir: string,
  srcDir: string,
  baseTokens: string,
  configure: boolean,
): TokenPlan {
  const plan: TokenPlan = {
    changes: [],
    needsSupplemental: false,
    created: [],
    unchanged: [],
    warnings: [],
  }

  const tokensFile = `${srcDir}/app/tokens.css`
  const tokensPath = join(appDir, tokensFile)
  const tokensDir = dirname(tokensPath)

  if (!existsSync(tokensPath)) {
    plan.changes.push({
      path: tokensFile,
      content: baseTokens,
      previous: null,
      label: 'tokens base',
    })
    plan.created.push(tokensFile)
    if (!configure) {
      plan.warnings.push(
        `Importa el tema una sola vez en tu entrada:\n  import '@/app/tokens.css'`,
      )
    }
    return plan
  }
  const existingTokens = readTextFile(tokensPath) ?? ''
  const declarations = collectDeclarations(baseTokens)
  const existingNames = new Set(
    collectDeclarations(existingTokens).map(([name]) => name),
  )
  const missing = declarations.filter(([name]) => !existingNames.has(name))

  if (missing.length === 0) {
    plan.unchanged.push(tokensFile)
  } else {
    const supplementalPath = join(tokensDir, 'tokens.quark-ui.css')
    const supplementalRelative = toPosixPath(relative(appDir, supplementalPath))
    const snippet = buildSupplementalTokens(missing)
    const previous = readTextFile(supplementalPath)

    if (previous === null) {
      plan.changes.push({
        path: supplementalRelative,
        content: snippet,
        previous: null,
        label: 'tokens suplementarios',
      })
      plan.created.push(supplementalRelative)
    } else if (previous === snippet) {
      plan.unchanged.push(supplementalRelative)
    } else {
      plan.warnings.push(
        `${supplementalRelative} ya existe con contenido distinto; no se sobrescribió.`,
      )
    }

    plan.needsSupplemental = true

    if (!configure) {
      plan.warnings.push(
        `Faltan ${missing.length} variables base en ${tokensFile}. ` +
          `Importa '${supplementalRelative}' después de tus tokens.`,
      )
    }
  }

  if (!configure) {
    plan.warnings.push(...checkTokenImports(appDir, srcDir, tokensDir))
  }

  return plan
}

function checkTypography(
  appDir: string,
  srcDir: string,
  canonical: string | undefined,
): string[] {
  if (!canonical) {
    return []
  }

  const file = `${srcDir}/app/typography.css`
  const existing = readTextFile(join(appDir, file))
  if (existing === null) {
    return []
  }

  const diagnosis = diagnoseTypography(canonical, existing)
  if (diagnosis.error) {
    return [`No se pudo revisar ${file}: ${diagnosis.error}`]
  }
  if (diagnosis.missing.length === 0) {
    return []
  }

  const sample = diagnosis.missing.slice(0, 4).join(', ')
  const remaining = diagnosis.missing.length - 4
  const suffix = remaining > 0 ? ` y ${remaining} más` : ''

  return [
    `La tipografía existente en ${file} no incluye ${diagnosis.missing.length} ` +
      `clases o propiedades del catálogo (${sample}${suffix}). ` +
      'Usa `quark-ui diff text --export <carpeta>` para fusionarlas sin sobrescribir tus valores.',
  ]
}

function checkTokenImports(
  appDir: string,
  srcDir: string,
  tokensDir: string,
): string[] {
  const warnings: string[] = []
  const sourceFiles = findFiles(appDir, srcDir)
  const baseImporters = sourceFiles.filter((file) =>
    /['"][^'"]*tokens\.css['"]/.test(readTextFile(file) ?? ''),
  )
  const supplementalImporters = sourceFiles.filter((file) =>
    /['"][^'"]*tokens\.quark-ui\.css['"]/.test(readTextFile(file) ?? ''),
  )
  const supplementalExists = existsSync(join(tokensDir, 'tokens.quark-ui.css'))

  if (baseImporters.length === 0) {
    warnings.push(
      `No se encontró un import de tokens.css. Añade en tu entrada:\n  import '@/app/tokens.css'`,
    )
  } else if (baseImporters.length > 1) {
    warnings.push(
      'tokens.css se importa en varios archivos. Mantén un único import base para evitar duplicados.',
    )
  }

  if (supplementalExists && supplementalImporters.length === 0) {
    warnings.push(
      "tokens.quark-ui.css existe pero no se importa. Añade import '@/app/tokens.quark-ui.css' después de tus tokens base.",
    )
  } else if (supplementalImporters.length > 1) {
    warnings.push(
      'tokens.quark-ui.css se importa en varios archivos. Mantén un único import.',
    )
  }

  return warnings
}

function applyChanges(appDir: string, changes: FileChange[]): void {
  const written: FileChange[] = []

  try {
    for (const change of changes) {
      const target = resolveWithin(appDir, change.path)
      assertNoSymlinkEscape(appDir, target)
      const current = readTextFile(target)

      if (change.previous === null) {
        if (current !== null) {
          throw new Error(`${change.path} ya existe; no se sobrescribió.`)
        }
        mkdirSync(dirname(target), { recursive: true })
        writeFileSync(target, change.content, { flag: 'wx' })
      } else {
        if (current === null || current !== change.previous) {
          throw new Error(
            `${change.path} cambió durante init; no se sobrescribió.`,
          )
        }
        writeFileSync(target, change.content)
      }

      written.push(change)
    }
  } catch (error) {
    for (const change of [...written].reverse()) {
      const target = resolveWithin(appDir, change.path)
      if (change.previous === null) {
        if (existsSync(target)) {
          unlinkSync(target)
        }
      } else {
        writeFileSync(target, change.previous)
      }
    }
    throw error
  }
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
