import { parse } from 'postcss'

export interface TypographyDiagnosis {
  missing: string[]
  customized: string[]
  error?: string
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
      error: error instanceof Error ? error.message : String(error),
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
