import * as ts from 'typescript'

export function scriptKind(file: string): ts.ScriptKind {
  if (file.endsWith('.mts') || file.endsWith('.ts')) {
    return ts.ScriptKind.TS
  }
  return ts.ScriptKind.JS
}

export function parse(file: string, raw: string): ts.SourceFile {
  return ts.createSourceFile(
    file,
    raw,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(file),
  )
}

export function unwrap(expression: ts.Expression): ts.Expression {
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

export function objectFromExpression(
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

export function findConfigObject(
  sourceFile: ts.SourceFile,
): ts.ObjectLiteralExpression | null {
  for (const statement of sourceFile.statements) {
    if (ts.isExportAssignment(statement) && !statement.isExportEquals) {
      return objectFromExpression(statement.expression)
    }
  }
  return null
}

export function propertyName(name: ts.PropertyName): string | null {
  if (
    ts.isIdentifier(name) ||
    ts.isStringLiteral(name) ||
    ts.isNoSubstitutionTemplateLiteral(name)
  ) {
    return name.text
  }
  return null
}

export type PropertyLookup =
  | { kind: 'found'; property: ts.PropertyAssignment }
  | { kind: 'absent' }
  | { kind: 'unknown'; reason: string }

export function lookupProperty(
  object: ts.ObjectLiteralExpression,
  name: string,
): PropertyLookup {
  const matches: ts.PropertyAssignment[] = []

  for (const property of object.properties) {
    if (ts.isSpreadAssignment(property)) {
      return { kind: 'unknown', reason: 'contiene un spread (...)' }
    }

    if (ts.isShorthandPropertyAssignment(property)) {
      if (property.name.text === name) {
        return {
          kind: 'unknown',
          reason: `declara ${name} como atajo`,
        }
      }
      continue
    }

    if (ts.isPropertyAssignment(property)) {
      const key = propertyName(property.name)
      if (key === null) {
        return { kind: 'unknown', reason: 'usa una clave calculada' }
      }
      if (key === name) {
        matches.push(property)
      }
      continue
    }

    if (
      ts.isMethodDeclaration(property) ||
      ts.isGetAccessorDeclaration(property) ||
      ts.isSetAccessorDeclaration(property)
    ) {
      const key = propertyName(property.name)
      if (key === null) {
        return { kind: 'unknown', reason: 'usa una clave calculada' }
      }
      if (key === name) {
        return {
          kind: 'unknown',
          reason: `define ${name} como método o acceso`,
        }
      }
    }
  }

  if (matches.length > 1) {
    return { kind: 'unknown', reason: `declara ${name} más de una vez` }
  }

  const [match] = matches
  return match ? { kind: 'found', property: match } : { kind: 'absent' }
}

export function stringValue(expression: ts.Expression): string | null {
  const value = unwrap(expression)
  if (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) {
    return value.text
  }
  return null
}

export function normalizeTarget(target: string): string {
  return target
    .replaceAll('\\', '/')
    .replace(/^\.\//, '')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')
}

export function fileUrlTarget(expression: ts.Expression): string | null {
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

export function evaluateAlias(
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

export function importsFileUrlToPath(sourceFile: ts.SourceFile): {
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
