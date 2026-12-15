import {
  existsSync,
  mkdirSync,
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
import { planTokens } from './tokens.js'
import { planTsconfigAlias, TS_ALIAS_SNIPPET } from './tsconfig-setup.js'
import { CONFIG_FILENAME, SCHEMA_VERSION, type UiLocalConfig } from './types.js'
import { inspectTypographyFile } from './typography.js'
import {
  inspectViteAlias,
  planViteAlias,
  viteAliasSnippet,
} from './vite-config.js'

export { collectDeclarations } from './tokens.js'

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

  const typographyCheck = inspectTypographyFile(
    appDir,
    srcDir,
    options.typography,
  )
  if (typographyCheck?.level === 'warning') {
    result.warnings.push(typographyCheck.message)
  }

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
