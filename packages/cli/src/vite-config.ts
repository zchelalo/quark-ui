import { existsSync } from 'node:fs'
import { join } from 'node:path'
import * as ts from 'typescript'
import { readTextFile } from './fs-utils.js'
import type { SetupPlan } from './setup.js'

export const VITE_CONFIGS = [
  'vite.config.ts',
  'vite.config.mts',
  'vite.config.js',
  'vite.config.mjs',
]

export type ViteAliasStatus =
  'ok' | 'missing' | 'conflict' | 'unverifiable' | 'no-config'

export interface ViteAliasInspection {
  status: ViteAliasStatus
  file?: string
  message?: string
}

interface Insertion {
  index: number
  text: string
}

type ViteAnalysis =
  | { status: 'ok' }
  | { status: 'missing'; insertions: Insertion[] }
  | { status: 'conflict' | 'unverifiable'; message: string }

const UNVERIFIABLE_CONFIG =
  'La configuración de Vite no se puede analizar con seguridad. Añade el alias @/ manualmente.'

function scriptKind(file: string): ts.ScriptKind {
  if (file.endsWith('.mts') || file.endsWith('.ts')) {
    return ts.ScriptKind.TS
  }
  return ts.ScriptKind.JS
}

function parse(file: string, raw: string): ts.SourceFile {
  return ts.createSourceFile(
    file,
    raw,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(file),
  )
}

function unwrap(expression: ts.Expression): ts.Expression {
  let current = expression
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current)
  ) {
    current = current.expression
  }
  return current
}

function objectFromExpression(
  expression: ts.Expression,
): ts.ObjectLiteralExpression | null {
  const value = unwrap(expression)
  if (ts.isObjectLiteralExpression(value)) {
    return value
  }
  if (
    ts.isCallExpression(value) &&
    ts.isIdentifier(value.expression) &&
    value.expression.text === 'defineConfig'
  ) {
    const [argument] = value.arguments
    if (argument && ts.isObjectLiteralExpression(unwrap(argument))) {
      return unwrap(argument) as ts.ObjectLiteralExpression
    }
  }
  return null
}

function findConfigObject(
  sourceFile: ts.SourceFile,
): ts.ObjectLiteralExpression | null {
  for (const statement of sourceFile.statements) {
    if (ts.isExportAssignment(statement) && !statement.isExportEquals) {
      return objectFromExpression(statement.expression)
    }
  }
  return null
}

function propertyName(name: ts.PropertyName): string | null {
  if (
    ts.isIdentifier(name) ||
    ts.isStringLiteral(name) ||
    ts.isNoSubstitutionTemplateLiteral(name)
  ) {
    return name.text
  }
  return null
}

function findProperty(
  object: ts.ObjectLiteralExpression,
  name: string,
): ts.PropertyAssignment | null {
  for (const property of object.properties) {
    if (
      ts.isPropertyAssignment(property) &&
      propertyName(property.name) === name
    ) {
      return property
    }
  }
  return null
}

function stringValue(expression: ts.Expression): string | null {
  const value = unwrap(expression)
  if (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) {
    return value.text
  }
  return null
}

function normalizeTarget(target: string): string {
  return target
    .replaceAll('\\', '/')
    .replace(/^\.\//, '')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')
}

function fileUrlTarget(expression: ts.Expression): string | null {
  const value = unwrap(expression)
  if (
    !ts.isCallExpression(value) ||
    !ts.isIdentifier(value.expression) ||
    value.expression.text !== 'fileURLToPath'
  ) {
    return null
  }

  const [argument] = value.arguments
  if (
    argument === undefined ||
    !ts.isNewExpression(unwrap(argument)) ||
    (unwrap(argument) as ts.NewExpression).expression.getText() !== 'URL'
  ) {
    return null
  }

  const url = unwrap(argument) as ts.NewExpression
  const [target] = url.arguments ?? []
  return target ? stringValue(target) : null
}

function evaluateAlias(
  expression: ts.Expression,
  srcDir: string,
): 'ok' | 'other' | 'unknown' {
  const literal = stringValue(expression)
  if (literal !== null) {
    return normalizeTarget(literal) === srcDir ? 'ok' : 'other'
  }

  const target = fileUrlTarget(expression)
  if (target !== null) {
    return normalizeTarget(target) === srcDir ? 'ok' : 'other'
  }

  return 'unknown'
}

function importsFileUrlToPath(sourceFile: ts.SourceFile): {
  available: boolean
  conflicting: boolean
} {
  let conflicting = false

  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement)) {
      continue
    }
    if (!ts.isStringLiteral(statement.moduleSpecifier)) {
      continue
    }

    const bindings = statement.importClause?.namedBindings
    if (bindings === undefined || !ts.isNamedImports(bindings)) {
      continue
    }

    const names = bindings.elements.map((element) => element.name.text)
    if (names.includes('fileURLToPath')) {
      if (statement.moduleSpecifier.text === 'node:url') {
        return { available: true, conflicting: false }
      }
      conflicting = true
    }

    if (
      statement.moduleSpecifier.text === 'node:url' &&
      names.length > 0 &&
      !names.includes('fileURLToPath')
    ) {
      conflicting = true
    }
  }

  return { available: false, conflicting }
}

function analyzeViteSource(
  file: string,
  raw: string,
  srcDir: string,
): ViteAnalysis {
  const sourceFile = parse(file, raw)
  const config = findConfigObject(sourceFile)

  if (config === null) {
    return { status: 'unverifiable', message: UNVERIFIABLE_CONFIG }
  }

  const aliasValue = `fileURLToPath(new URL('./${srcDir}', import.meta.url))`
  const resolve = findProperty(config, 'resolve')

  if (resolve === null) {
    return {
      status: 'missing',
      insertions: [
        {
          index: config.getStart(sourceFile) + 1,
          text: `\n  resolve: {\n    alias: { '@': ${aliasValue} },\n  },`,
        },
      ],
    }
  }

  if (!ts.isObjectLiteralExpression(unwrap(resolve.initializer))) {
    return {
      status: 'unverifiable',
      message: `resolve no es un objeto literal en ${file}. Añade el alias @/ manualmente.`,
    }
  }
  const resolveObject = unwrap(
    resolve.initializer,
  ) as ts.ObjectLiteralExpression
  const alias = findProperty(resolveObject, 'alias')

  if (alias === null) {
    return {
      status: 'missing',
      insertions: [
        {
          index: resolveObject.getStart(sourceFile) + 1,
          text: `\n    alias: { '@': ${aliasValue} },`,
        },
      ],
    }
  }

  if (!ts.isObjectLiteralExpression(unwrap(alias.initializer))) {
    return {
      status: 'unverifiable',
      message: `alias no es un objeto literal en ${file}. Añade el alias @/ manualmente.`,
    }
  }
  const aliasObject = unwrap(alias.initializer) as ts.ObjectLiteralExpression
  const at = findProperty(aliasObject, '@')

  if (at === null) {
    return {
      status: 'missing',
      insertions: [
        {
          index: aliasObject.getStart(sourceFile) + 1,
          text: `\n      '@': ${aliasValue},`,
        },
      ],
    }
  }

  const verdict = evaluateAlias(at.initializer, srcDir)
  if (verdict === 'ok') {
    return { status: 'ok' }
  }
  if (verdict === 'other') {
    return {
      status: 'conflict',
      message: `El alias @ en ${file} apunta a otro destino. Ajusta el alias a ./${srcDir} manualmente.`,
    }
  }

  return {
    status: 'unverifiable',
    message: `No se pudo verificar el destino del alias @ en ${file}. Añade el alias a ./${srcDir} manualmente.`,
  }
}

export function findViteConfig(appDir: string): string | null {
  for (const candidate of VITE_CONFIGS) {
    if (existsSync(join(appDir, candidate))) {
      return candidate
    }
  }
  return null
}

export function inspectViteAlias(
  appDir: string,
  srcDir: string,
): ViteAliasInspection {
  const file = findViteConfig(appDir)
  if (file === null) {
    return { status: 'no-config' }
  }

  const raw = readTextFile(join(appDir, file))
  if (raw === null) {
    return {
      status: 'unverifiable',
      file,
      message: `No se pudo leer ${file}.`,
    }
  }

  const analysis = analyzeViteSource(file, raw, srcDir)
  if (analysis.status === 'ok') {
    return { status: 'ok', file }
  }
  if (analysis.status === 'missing') {
    return { status: 'missing', file }
  }
  return { status: analysis.status, file, message: analysis.message }
}

export function planViteAlias(appDir: string, srcDir: string): SetupPlan {
  const plan: SetupPlan = {
    changes: [],
    errors: [],
    warnings: [],
    unchanged: [],
  }

  const file = findViteConfig(appDir)
  if (file === null) {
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

  const analysis = analyzeViteSource(file, raw, srcDir)
  if (analysis.status === 'ok') {
    plan.unchanged.push(file)
    return plan
  }
  if (analysis.status !== 'missing') {
    plan.errors.push(`${analysis.message}\n${viteAliasSnippet(srcDir)}`)
    return plan
  }

  const sourceFile = parse(file, raw)
  const imports = importsFileUrlToPath(sourceFile)
  if (imports.conflicting) {
    plan.errors.push(
      `La configuración de Vite ya importa desde node:url sin fileURLToPath. Añade el alias @/ manualmente en ${file}:\n${viteAliasSnippet(srcDir)}`,
    )
    return plan
  }

  let content = raw
  for (const insertion of [...analysis.insertions].sort(
    (a, b) => b.index - a.index,
  )) {
    content = `${content.slice(0, insertion.index)}${insertion.text}${content.slice(
      insertion.index,
    )}`
  }
  if (!imports.available) {
    content = `import { fileURLToPath, URL } from 'node:url'\n${content}`
  }

  if (analyzeViteSource(file, content, srcDir).status !== 'ok') {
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

export function viteAliasSnippet(srcDir: string): string {
  return `import { fileURLToPath, URL } from 'node:url'

resolve: {
  alias: { '@': fileURLToPath(new URL('./${srcDir}', import.meta.url)) }
}`
}
