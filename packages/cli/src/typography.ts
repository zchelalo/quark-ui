import { parse } from 'postcss'
import {
  assertNoSymlinkEscape,
  readTextFile,
  resolveWithin,
} from './fs-utils.js'

export interface TypographyDiagnosis {
  missing: string[]
  customized: string[]
  error?: string
}

export interface TypographyFileCheck {
  level: 'ok' | 'warning'
  message: string
}

type Declarations = Map<string, Map<string, Set<string>>>

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function collect(css: string): Declarations {
  const declarations: Declarations = new Map()
  const root = parse(css)

  root.walkRules((rule) => {
    for (const selector of rule.selectors) {
      const normalizedSelector = normalize(selector)
      let properties = declarations.get(normalizedSelector)
      if (!properties) {
        properties = new Map()
        declarations.set(normalizedSelector, properties)
      }

      rule.walkDecls((declaration) => {
        const property = declaration.prop.trim()
        let values = properties?.get(property)
        if (!values) {
          values = new Set()
          properties?.set(property, values)
        }
        values?.add(normalize(declaration.value))
      })
    }
  })

  return declarations
}

function errorReason(error: unknown): string {
  if (
    error !== null &&
    typeof error === 'object' &&
    'reason' in error &&
    typeof error.reason === 'string'
  ) {
    return error.reason
  }
  return 'No se pudo analizar el CSS.'
}

export function diagnoseTypography(
  canonical: string,
  existing: string,
): TypographyDiagnosis {
  let expected: Declarations
  let current: Declarations

  try {
    expected = collect(canonical)
    current = collect(existing)
  } catch (error) {
    return {
      missing: [],
      customized: [],
      error: errorReason(error),
    }
  }

  const missing = new Set<string>()
  const customized = new Set<string>()

  for (const [selector, properties] of expected) {
    const localProperties = current.get(selector)
    for (const [property, values] of properties) {
      const localValues = localProperties?.get(property)
      if (!localValues || localValues.size === 0) {
        missing.add(`${selector} · ${property}`)
        continue
      }
      for (const value of values) {
        if (!localValues.has(value)) {
          customized.add(`${selector} · ${property}`)
        }
      }
    }
  }

  return {
    missing: [...missing].sort(),
    customized: [...customized].sort(),
  }
}

export function inspectTypographyFile(
  appDir: string,
  srcDir: string,
  canonical: string | undefined,
): TypographyFileCheck | null {
  if (!canonical) {
    return null
  }

  const file = `${srcDir}/app/typography.css`
  let target: string
  try {
    target = resolveWithin(appDir, file)
    assertNoSymlinkEscape(appDir, target)
  } catch (error) {
    return {
      level: 'warning',
      message: `No se pudo revisar ${file}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    }
  }

  let existing: string | null
  try {
    existing = readTextFile(target)
  } catch (error) {
    return {
      level: 'warning',
      message: `No se pudo revisar ${file}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    }
  }

  if (existing === null) {
    return null
  }

  const diagnosis = diagnoseTypography(canonical, existing)
  if (diagnosis.error) {
    return {
      level: 'warning',
      message: `No se pudo revisar ${file}: ${diagnosis.error}`,
    }
  }

  if (diagnosis.missing.length > 0) {
    const sample = diagnosis.missing.slice(0, 4).join(', ')
    const remaining = diagnosis.missing.length - 4
    const suffix = remaining > 0 ? ` y ${remaining} más` : ''
    return {
      level: 'warning',
      message:
        `La tipografía existente en ${file} no incluye ${diagnosis.missing.length} ` +
        `clases o propiedades del catálogo (${sample}${suffix}). ` +
        'Usa `quark-ui diff text --export <carpeta>` para fusionarlas sin sobrescribir tus valores.',
    }
  }

  if (diagnosis.customized.length > 0) {
    return {
      level: 'ok',
      message: `${file} está personalizado y conserva las clases del catálogo.`,
    }
  }

  return {
    level: 'ok',
    message: `${file} coincide con la tipografía del catálogo.`,
  }
}
