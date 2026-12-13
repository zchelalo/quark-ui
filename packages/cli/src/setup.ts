import { existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { applyEdits, modify } from 'jsonc-parser'
import {
  findTsconfigs,
  hasAlias,
  hasAliasText,
  hasViteAlias,
  hasViteAliasText,
  stripJsonComments,
} from './app-config.js'
import {
  assertSafeRelativePath,
  readTextFile,
  toPosixPath,
} from './fs-utils.js'

export interface FileChange {
  path: string
  content: string
  previous: string | null
  label: string
}

export interface SetupPlan {
  changes: FileChange[]
  errors: string[]
  warnings: string[]
  unchanged: string[]
}

const TS_ALIAS_SNIPPET = `"compilerOptions": {
  "baseUrl": ".",
  "paths": { "@/*": ["./src/*"] }
}`

export { TS_ALIAS_SNIPPET }

const VITE_CONFIGS = [
  'vite.config.ts',
  'vite.config.mts',
  'vite.config.js',
  'vite.config.mjs',
]

function emptyPlan(): SetupPlan {
  return { changes: [], errors: [], warnings: [], unchanged: [] }
}

function parseJsonc(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(stripJsonComments(raw))
    if (typeof parsed !== 'object' || parsed === null) {
      return null
    }
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

function aliasTargets(raw: string): string[] | null {
  const parsed = parseJsonc(raw)
  const paths = parsed?.compilerOptions
  if (typeof paths !== 'object' || paths === null) {
    return null
  }
  const value = (paths as { paths?: unknown }).paths
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const target = (value as Record<string, unknown>)['@/*']
  if (target === undefined) {
    return null
  }
  const list = Array.isArray(target) ? target : [target]
  return list.filter((entry): entry is string => typeof entry === 'string')
}

function includeCoversSrc(parsed: Record<string, unknown>): boolean {
  const references = parsed.references
  const hasReferences = Array.isArray(references) && references.length > 0
  const include = parsed.include

  if (!Array.isArray(include)) {
    return !hasReferences
  }

  return include.some((entry) => {
    if (typeof entry !== 'string') {
      return false
    }
    const normalized = entry.replaceAll('\\', '/').replace(/^\.\//, '')
    return normalized === 'src' || normalized.startsWith('src/')
  })
}

function selectTsconfig(
  appDir: string,
  configs: string[],
): { path: string } | { error: string } {
  const covering = configs.filter((file) => {
    const raw = readTextFile(file)
    const parsed = raw === null ? null : parseJsonc(raw)
    return parsed !== null && includeCoversSrc(parsed)
  })

  if (covering.length === 1) {
    const [file] = covering
    if (file !== undefined) {
      return { path: file }
    }
  }

  if (covering.length > 1) {
    const app = covering.find((file) => file.endsWith('tsconfig.app.json'))
    if (app !== undefined) {
      return { path: app }
    }
    return {
      error: `Varios tsconfig.json compilan src (${covering
        .map((file) => toPosixPath(relative(appDir, file)))
        .join(', ')}). Configura el alias @/ manualmente.`,
    }
  }

  const root = join(appDir, 'tsconfig.json')
  if (!configs.includes(root)) {
    return {
      error: `No se encontró tsconfig.json. Añade el alias antes de continuar:\n${TS_ALIAS_SNIPPET}`,
    }
  }

  const rootRaw = readTextFile(root)
  const rootParsed = rootRaw === null ? null : parseJsonc(rootRaw)
  const references = rootParsed?.references
  if (Array.isArray(references) && references.length > 0) {
    return {
      error:
        'El tsconfig.json raíz solo contiene referencias y ninguno de sus proyectos incluye src. Configura el alias @/ manualmente.',
    }
  }

  return { path: root }
}

export function planTsconfigAlias(appDir: string, srcDir: string): SetupPlan {
  const plan = emptyPlan()
  const configs = findTsconfigs(appDir)

  if (configs.length === 0) {
    plan.errors.push(
      `No se encontró tsconfig.json. Añade el alias antes de continuar:\n${TS_ALIAS_SNIPPET}`,
    )
    return plan
  }

  if (configs.some((file) => hasAlias(file))) {
    const file = configs.find((candidate) => hasAlias(candidate))
    if (file !== undefined) {
      plan.unchanged.push(toPosixPath(relative(appDir, file)))
    }
    return plan
  }

  for (const file of configs) {
    const raw = readTextFile(file)
    if (raw === null) {
      continue
    }
    const targets = aliasTargets(raw)
    if (targets !== null && targets.length > 0) {
      plan.errors.push(
        `El alias @/ en ${toPosixPath(relative(appDir, file))} apunta a ${targets.join(
          ', ',
        )}. Ajusta el alias a ./${srcDir}/* manualmente.`,
      )
    }
  }

  if (plan.errors.length > 0) {
    return plan
  }

  const selection = selectTsconfig(appDir, configs)
  if ('error' in selection) {
    plan.errors.push(selection.error)
    return plan
  }

  const raw = readTextFile(selection.path)
  if (raw === null) {
    plan.errors.push(
      `No se pudo leer ${toPosixPath(relative(appDir, selection.path))}.`,
    )
    return plan
  }

  let content: string
  try {
    const edits = modify(
      raw,
      ['compilerOptions', 'paths', '@/*'],
      [`./${srcDir}/*`],
      { formattingOptions: { insertSpaces: true, tabSize: 2 } },
    )
    content = applyEdits(raw, edits)
  } catch {
    plan.errors.push(
      `No se pudo actualizar ${toPosixPath(relative(appDir, selection.path))} automáticamente. Añade el alias manualmente:\n${TS_ALIAS_SNIPPET}`,
    )
    return plan
  }

  if (!hasAliasText(content)) {
    plan.errors.push(
      `No se pudo verificar el alias en ${toPosixPath(relative(appDir, selection.path))}. Añádelo manualmente:\n${TS_ALIAS_SNIPPET}`,
    )
    return plan
  }

  plan.changes.push({
    path: toPosixPath(relative(appDir, selection.path)),
    content,
    previous: raw,
    label: 'alias @ en TypeScript',
  })
  return plan
}

export function planViteAlias(appDir: string, srcDir: string): SetupPlan {
  const plan = emptyPlan()

  if (hasViteAlias(appDir)) {
    const file = VITE_CONFIGS.find((candidate) =>
      existsSync(join(appDir, candidate)),
    )
    if (file !== undefined) {
      plan.unchanged.push(file)
    }
    return plan
  }

  const file = VITE_CONFIGS.find((candidate) =>
    existsSync(join(appDir, candidate)),
  )
  if (file === undefined) {
    plan.errors.push(
      `No se encontró vite.config.ts. Añade el alias a mano:\n${viteAliasSnippet(srcDir)}`,
    )
    return plan
  }

  const raw = readTextFile(join(appDir, file))
  if (raw === null) {
    plan.errors.push(`No se pudo leer ${file}.`)
    return plan
  }

  if (/['"]@['"]\s*:/.test(raw)) {
    plan.errors.push(
      `La configuración de Vite ya define @ con otro destino. Ajusta el alias a ./${srcDir} manualmente en ${file}:\n${viteAliasSnippet(srcDir)}`,
    )
    return plan
  }

  const aliasEntry = `alias: { '@': fileURLToPath(new URL('./${srcDir}', import.meta.url)) },`
  const resolveEntry = `resolve: {\n    ${aliasEntry}\n  },`
  const aliasObjectMatch = /\balias\s*:\s*\{/.exec(raw)

  if (/\balias\s*:/.test(raw) && aliasObjectMatch === null) {
    plan.errors.push(
      `La configuración de Vite define alias fuera de un objeto literal. Añade el alias @/ manualmente en ${file}:\n${viteAliasSnippet(srcDir)}`,
    )
    return plan
  }

  let insertion: { index: number; text: string } | null = null

  if (aliasObjectMatch !== null) {
    insertion = {
      index: aliasObjectMatch.index + aliasObjectMatch[0].length,
      text: `\n      '@': fileURLToPath(new URL('./${srcDir}', import.meta.url)),`,
    }
  } else {
    const resolveMatch = /\bresolve\s*:\s*\{/.exec(raw)
    if (resolveMatch !== null) {
      insertion = {
        index: resolveMatch.index + resolveMatch[0].length,
        text: `\n    ${aliasEntry}`,
      }
    } else {
      const objectMatch =
        /\bdefineConfig\s*\(\s*\{/.exec(raw) ??
        /\bexport\s+default\s*\{/.exec(raw)
      if (objectMatch !== null) {
        insertion = {
          index: objectMatch.index + objectMatch[0].length,
          text: `\n  ${resolveEntry}`,
        }
      }
    }
  }

  if (insertion === null) {
    plan.errors.push(
      `No se pudo localizar el objeto de configuración en ${file}. Añade el alias @/ manualmente:\n${viteAliasSnippet(srcDir)}`,
    )
    return plan
  }

  let content = `${raw.slice(0, insertion.index)}${insertion.text}${raw.slice(
    insertion.index,
  )}`

  const hasFileUrl = /\bfileURLToPath\b/.test(raw)
  const importsNodeUrl = /from\s+['"]node:url['"]/.test(raw)

  if (!hasFileUrl && importsNodeUrl) {
    plan.errors.push(
      `La configuración de Vite ya importa desde node:url sin fileURLToPath. Añade el alias @/ manualmente en ${file}:\n${viteAliasSnippet(srcDir)}`,
    )
    return plan
  }

  if (!hasFileUrl) {
    content = `import { fileURLToPath, URL } from 'node:url'\n${content}`
  }

  if (!hasViteAliasText(content)) {
    plan.errors.push(
      `No se pudo verificar el alias en ${file}. Añádelo manualmente:\n${viteAliasSnippet(srcDir)}`,
    )
    return plan
  }

  plan.changes.push({
    path: file,
    content,
    previous: raw,
    label: 'alias @ en Vite',
  })
  return plan
}

export function findEntryFile(
  appDir: string,
): { path: string } | { error: string } {
  const html = readTextFile(join(appDir, 'index.html'))
  if (html === null) {
    return {
      error:
        'No se encontró index.html para localizar la entrada de la app. Añade el import de los tokens manualmente.',
    }
  }

  const sources: string[] = []
  for (const tag of html.matchAll(/<\s*script\b[^>]*>/gi)) {
    const attributes = tag[0]
    if (!/\btype\s*=\s*["']module["']/i.test(attributes)) {
      continue
    }
    const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attributes)
    const value = src?.[1]
    if (value === undefined) {
      continue
    }
    if (/^(?:https?:)?\/\//i.test(value) || value.startsWith('data:')) {
      continue
    }
    sources.push(value.split(/[?#]/)[0] ?? value)
  }

  if (sources.length !== 1) {
    return {
      error:
        sources.length === 0
          ? 'No se encontró un script de entrada en index.html. Añade el import de los tokens manualmente.'
          : `index.html declara varias entradas (${sources.join(', ')}). Añade el import de los tokens manualmente.`,
    }
  }

  const source = sources[0]
  if (source === undefined) {
    return { error: 'No se pudo resolver la entrada de la app.' }
  }

  const relativePath = source.replace(/^\.?\//, '')
  try {
    assertSafeRelativePath(relativePath)
  } catch {
    return { error: `La entrada ${source} no es una ruta válida.` }
  }

  const target = join(appDir, relativePath)
  if (!existsSync(target)) {
    return {
      error: `La entrada ${source} de index.html no existe. Añade el import de los tokens manualmente.`,
    }
  }

  return { path: target }
}

function isImported(text: string, specifier: string): boolean {
  const body = specifier.replace(/^@\//, '')
  const escaped = body.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`['"](?:@/|\\.{1,2}/)?${escaped}['"]`).test(text)
}

export function planTokenImports(
  appDir: string,
  specifiers: string[],
): SetupPlan {
  const plan = emptyPlan()
  const unique = [...new Set(specifiers)]
  if (unique.length === 0) {
    return plan
  }

  const entry = findEntryFile(appDir)
  if ('error' in entry) {
    plan.errors.push(
      `${entry.error}\n  ${unique.map((specifier) => `import '${specifier}'`).join('\n  ')}`,
    )
    return plan
  }

  const entryPath = toPosixPath(relative(appDir, entry.path))
  const raw = readTextFile(entry.path)
  if (raw === null) {
    plan.errors.push(`No se pudo leer ${entryPath}.`)
    return plan
  }

  const missing = unique.filter((specifier) => !isImported(raw, specifier))
  if (missing.length === 0) {
    plan.unchanged.push(entryPath)
    return plan
  }

  const directive = /^(?:'use (?:client|server)'|"use (?:client|server)")\s*\n/
  const match = directive.exec(raw)
  const index = match === null ? 0 : match[0].length
  const block = missing.map((specifier) => `import '${specifier}'\n`).join('')
  const content = `${raw.slice(0, index)}${block}${raw.slice(index)}`

  plan.changes.push({
    path: entryPath,
    content,
    previous: raw,
    label: 'import de tokens',
  })
  return plan
}

export function viteAliasSnippet(srcDir: string): string {
  return `import { fileURLToPath, URL } from 'node:url'

resolve: {
  alias: { '@': fileURLToPath(new URL('./${srcDir}', import.meta.url)) }
}`
}
