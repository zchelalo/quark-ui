import { join } from 'node:path'
import {
  entryImports,
  parseEntry,
  readEntry,
  resolveEntrySpecifier,
  tokenFiles,
  tokenSpecifier,
} from './entry.js'

export { findEntryFile } from './entry.js'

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

function emptyPlan(): SetupPlan {
  return { changes: [], errors: [], warnings: [], unchanged: [] }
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
