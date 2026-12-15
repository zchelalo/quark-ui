import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { readTextFile, toPosixPath } from './fs-utils.js'
import type { FileChange } from './setup.js'

export interface TokenPlan {
  changes: FileChange[]
  needsSupplemental: boolean
  created: string[]
  unchanged: string[]
  warnings: string[]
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

export function findFiles(appDir: string, entry: string): string[] {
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

export function checkTokenImports(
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

export function planTokens(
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
