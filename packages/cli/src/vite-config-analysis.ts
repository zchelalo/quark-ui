import * as ts from 'typescript'
import {
  evaluateAlias,
  findConfigObject,
  lookupProperty,
  parse,
  unwrap,
} from './vite-config-ast.js'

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

export function analyzeViteSource(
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
  const resolveLookup = lookupProperty(config, 'resolve')

  if (resolveLookup.kind === 'unknown') {
    return {
      status: 'unverifiable',
      message: `El objeto de configuración de Vite ${resolveLookup.reason}; no se puede verificar resolve. Añade el alias @/ manualmente en ${file}.`,
    }
  }

  if (resolveLookup.kind === 'absent') {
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

  const resolve = resolveLookup.property
  if (!ts.isObjectLiteralExpression(unwrap(resolve.initializer))) {
    return {
      status: 'unverifiable',
      message: `resolve no es un objeto literal en ${file}. Añade el alias @/ manualmente.`,
    }
  }
  const resolveObject = unwrap(
    resolve.initializer,
  ) as ts.ObjectLiteralExpression
  const aliasLookup = lookupProperty(resolveObject, 'alias')

  if (aliasLookup.kind === 'unknown') {
    return {
      status: 'unverifiable',
      message: `resolve ${aliasLookup.reason}; no se puede verificar alias. Añade el alias @/ manualmente en ${file}.`,
    }
  }

  if (aliasLookup.kind === 'absent') {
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

  const alias = aliasLookup.property
  if (!ts.isObjectLiteralExpression(unwrap(alias.initializer))) {
    return {
      status: 'unverifiable',
      message: `alias no es un objeto literal en ${file}. Añade el alias @/ manualmente.`,
    }
  }
  const aliasObject = unwrap(alias.initializer) as ts.ObjectLiteralExpression
  const atLookup = lookupProperty(aliasObject, '@')

  if (atLookup.kind === 'unknown') {
    return {
      status: 'unverifiable',
      message: `resolve.alias ${atLookup.reason}; no se puede verificar @. Añade el alias @/ manualmente en ${file}.`,
    }
  }

  if (atLookup.kind === 'absent') {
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

  const at = atLookup.property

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
