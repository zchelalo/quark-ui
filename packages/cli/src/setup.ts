import { existsSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import * as ts from 'typescript'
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

export type TokenImportStatus =
  | 'ok'
  | 'base-only'
  | 'supplemental-only'
  | 'none'
  | 'reverse'
  | 'duplicate'
  | 'unknown-entry'

export interface TokenImportInspection {
  status: TokenImportStatus
  entryPath?: string
  message?: string
}

interface ImportNode {
  start: number
  end: number
}

function emptyPlan(): SetupPlan {
  return { changes: [], errors: [], warnings: [], unchanged: [] }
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

function scriptKind(path: string): ts.ScriptKind {
  if (path.endsWith('.tsx')) {
    return ts.ScriptKind.TSX
  }
  if (path.endsWith('.jsx')) {
    return ts.ScriptKind.JSX
  }
  if (path.endsWith('.ts') || path.endsWith('.mts')) {
    return ts.ScriptKind.TS
  }
  return ts.ScriptKind.JS
}

function parseEntry(path: string, raw: string): ts.SourceFile {
  return ts.createSourceFile(
    path,
    raw,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(path),
  )
}

function entryImports(sourceFile: ts.SourceFile): {
  specifier: string
  node: ImportNode
}[] {
  const imports: { specifier: string; node: ImportNode }[] = []

  for (const statement of sourceFile.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      imports.push({
        specifier: statement.moduleSpecifier.text,
        node: {
          start: statement.getStart(sourceFile),
          end: statement.getEnd(),
        },
      })
    }
  }

  return imports
}

function resolveEntrySpecifier(
  appDir: string,
  entryPath: string,
  srcDir: string,
  specifier: string,
): string | null {
  if (specifier.startsWith('@/')) {
    return toPosixPath(`${srcDir}/${specifier.slice(2)}`)
  }
  if (specifier.startsWith('.')) {
    const target = resolve(dirname(entryPath), specifier)
    return toPosixPath(relative(appDir, target))
  }
  return null
}

function tokenFiles(srcDir: string): {
  base: string
  supplemental: string
} {
  return {
    base: toPosixPath(`${srcDir}/app/tokens.css`),
    supplemental: toPosixPath(`${srcDir}/app/tokens.quark-ui.css`),
  }
}

function tokenSpecifier(path: string, srcDir: string): string {
  return `@/${toPosixPath(relative(srcDir, path))}`
}

function readEntry(
  appDir: string,
): { entryPath: string; raw: string } | { error: string } {
  const entry = findEntryFile(appDir)
  if ('error' in entry) {
    return entry
  }
  const raw = readTextFile(entry.path)
  if (raw === null) {
    return {
      error: `No se pudo leer ${toPosixPath(relative(appDir, entry.path))}.`,
    }
  }
  return { entryPath: toPosixPath(relative(appDir, entry.path)), raw }
}

export function inspectTokenImports(
  appDir: string,
  srcDir: string,
): TokenImportInspection {
  const entry = readEntry(appDir)
  if ('error' in entry) {
    return { status: 'unknown-entry', message: entry.error }
  }

  const files = tokenFiles(srcDir)
  const sourceFile = parseEntry(entry.entryPath, entry.raw)
  const matches = entryImports(sourceFile)
    .map((entryImport) => ({
      target: resolveEntrySpecifier(
        appDir,
        join(appDir, entry.entryPath),
        srcDir,
        entryImport.specifier,
      ),
      node: entryImport.node,
    }))
    .filter(
      (match) =>
        match.target === files.base || match.target === files.supplemental,
    )

  const baseImports = matches.filter((match) => match.target === files.base)
  const supplementalImports = matches.filter(
    (match) => match.target === files.supplemental,
  )

  if (baseImports.length > 1 || supplementalImports.length > 1) {
    return {
      status: 'duplicate',
      entryPath: entry.entryPath,
      message: `Los tokens se importan más de una vez en ${entry.entryPath}. Deja un único import en el orden correcto.`,
    }
  }

  const base = baseImports[0]
  const supplemental = supplementalImports[0]

  if (base && supplemental) {
    return {
      status: base.node.start < supplemental.node.start ? 'ok' : 'reverse',
      entryPath: entry.entryPath,
    }
  }
  if (base) {
    return { status: 'base-only', entryPath: entry.entryPath }
  }
  if (supplemental) {
    return { status: 'supplemental-only', entryPath: entry.entryPath }
  }
  return { status: 'none', entryPath: entry.entryPath }
}

export function planTokenImports(
  appDir: string,
  srcDir: string,
  includeSupplemental: boolean,
): SetupPlan {
  const plan = emptyPlan()
  const entry = readEntry(appDir)
  if ('error' in entry) {
    const files = tokenFiles(srcDir)
    const lines = [`import '${tokenSpecifier(files.base, srcDir)}'`]
    if (includeSupplemental) {
      lines.push(`import '${tokenSpecifier(files.supplemental, srcDir)}'`)
    }
    plan.errors.push(`${entry.error}\n  ${lines.join('\n  ')}`)
    return plan
  }

  const inspection = inspectTokenImports(appDir, srcDir)
  if (inspection.status === 'unknown-entry') {
    plan.errors.push(inspection.message ?? 'No se pudo analizar la entrada.')
    return plan
  }
  if (inspection.status === 'duplicate' || inspection.status === 'reverse') {
    plan.errors.push(
      inspection.message ??
        (inspection.status === 'reverse'
          ? `Los imports de tokens están en orden inverso en ${entry.entryPath}.`
          : `Los tokens se importan más de una vez en ${entry.entryPath}.`),
    )
    return plan
  }
  if (inspection.status === 'ok') {
    plan.unchanged.push(entry.entryPath)
    return plan
  }

  const files = tokenFiles(srcDir)
  const baseSpecifier = tokenSpecifier(files.base, srcDir)
  const supplementalSpecifier = tokenSpecifier(files.supplemental, srcDir)
  const sourceFile = parseEntry(entry.entryPath, entry.raw)
  const imports = entryImports(sourceFile)
  const located = imports
    .map((entryImport) => ({
      target: resolveEntrySpecifier(
        appDir,
        join(appDir, entry.entryPath),
        srcDir,
        entryImport.specifier,
      ),
      node: entryImport.node,
    }))
    .filter(
      (match) =>
        match.target === files.base || match.target === files.supplemental,
    )

  let content = entry.raw

  if (inspection.status === 'base-only') {
    if (!includeSupplemental) {
      plan.unchanged.push(entry.entryPath)
      return plan
    }
    const base = located.find((match) => match.target === files.base)
    if (base === undefined) {
      plan.errors.push(
        `No se pudo localizar el import base en ${entry.entryPath}.`,
      )
      return plan
    }
    const lineEnd = entry.raw.indexOf('\n', base.node.end)
    const index = lineEnd === -1 ? entry.raw.length : lineEnd
    content = `${entry.raw.slice(0, index)}\nimport '${supplementalSpecifier}'${entry.raw.slice(index)}`
  } else if (inspection.status === 'supplemental-only') {
    const supplemental = located.find(
      (match) => match.target === files.supplemental,
    )
    if (supplemental === undefined) {
      plan.errors.push(
        `No se pudo localizar el import suplementario en ${entry.entryPath}.`,
      )
      return plan
    }
    content = `${entry.raw.slice(0, supplemental.node.start)}import '${baseSpecifier}'\n${entry.raw.slice(supplemental.node.start)}`
  } else {
    const directive =
      /^(?:'use (?:client|server)'|"use (?:client|server)")\s*\n/
    const match = directive.exec(entry.raw)
    const index = match === null ? 0 : match[0].length
    const block = [
      baseSpecifier,
      ...(includeSupplemental ? [supplementalSpecifier] : []),
    ]
      .map((specifier) => `import '${specifier}'\n`)
      .join('')
    content = `${entry.raw.slice(0, index)}${block}${entry.raw.slice(index)}`
  }

  plan.changes.push({
    path: entry.entryPath,
    content,
    previous: entry.raw,
    label: 'import de tokens',
  })
  return plan
}
