import { existsSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import * as ts from 'typescript'
import {
  assertSafeRelativePath,
  readTextFile,
  toPosixPath,
} from './fs-utils.js'

interface ImportNode {
  start: number
  end: number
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

export function parseEntry(path: string, raw: string): ts.SourceFile {
  return ts.createSourceFile(
    path,
    raw,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(path),
  )
}

export function entryImports(sourceFile: ts.SourceFile): {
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

export function resolveEntrySpecifier(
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

export function tokenFiles(srcDir: string): {
  base: string
  supplemental: string
} {
  return {
    base: toPosixPath(`${srcDir}/app/tokens.css`),
    supplemental: toPosixPath(`${srcDir}/app/tokens.quark-ui.css`),
  }
}

export function tokenSpecifier(path: string, srcDir: string): string {
  return `@/${toPosixPath(relative(srcDir, path))}`
}

export function readEntry(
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
