import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { readTextFile } from './fs-utils.js'

export function findTsconfigs(appDir: string): string[] {
  const rootConfig = join(appDir, 'tsconfig.json')
  if (!existsSync(rootConfig)) {
    return []
  }

  const queue = [rootConfig]
  const seen = new Set<string>()

  while (queue.length > 0) {
    const file = queue.shift()
    if (file === undefined || seen.has(file)) {
      continue
    }
    seen.add(file)

    const raw = readTextFile(file)
    if (raw === null) {
      continue
    }

    let parsed: { references?: unknown }
    try {
      parsed = JSON.parse(stripJsonComments(raw)) as { references?: unknown }
    } catch {
      continue
    }

    if (!Array.isArray(parsed.references)) {
      continue
    }

    for (const reference of parsed.references) {
      if (
        typeof reference !== 'object' ||
        reference === null ||
        typeof (reference as { path?: unknown }).path !== 'string'
      ) {
        continue
      }

      const referencePath = join(
        dirname(file),
        (reference as { path: string }).path,
      )
      const candidate = referencePath.endsWith('.json')
        ? referencePath
        : join(referencePath, 'tsconfig.json')

      if (existsSync(candidate)) {
        queue.push(candidate)
      }
    }
  }

  return [...seen]
}

export function hasAliasText(raw: string): boolean {
  let parsed: {
    compilerOptions?: { paths?: Record<string, unknown> }
  }
  try {
    parsed = JSON.parse(stripJsonComments(raw)) as typeof parsed
  } catch {
    return false
  }

  const paths = parsed.compilerOptions?.paths
  if (!paths) {
    return false
  }

  const value = paths['@/*']
  const candidates = Array.isArray(value) ? value : [value]

  return candidates.some((candidate) => {
    if (typeof candidate !== 'string') {
      return false
    }
    const normalized = candidate
      .replaceAll('\\', '/')
      .replace(/^\.\//, '')
      .replace(/\/+$/, '')
    return normalized === 'src/*' && !normalized.includes('..')
  })
}

export function hasAlias(tsconfigPath: string): boolean {
  const raw = readTextFile(tsconfigPath)
  return raw !== null && hasAliasText(raw)
}

export function hasViteAliasText(raw: string): boolean {
  const aliasIndex = raw.search(/['"]@['"]\s*:/)
  if (aliasIndex === -1) {
    return false
  }

  return raw.slice(aliasIndex, aliasIndex + 400).includes('src')
}

export function hasViteAlias(appDir: string): boolean {
  const candidates = [
    'vite.config.ts',
    'vite.config.mts',
    'vite.config.js',
    'vite.config.mjs',
  ]

  for (const candidate of candidates) {
    const raw = readTextFile(join(appDir, candidate))
    if (raw === null) {
      continue
    }

    return hasViteAliasText(raw)
  }

  return false
}

export function stripJsonComments(text: string): string {
  let result = ''
  let inString = false
  let inLineComment = false
  let inBlockComment = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index)
    const next = text.charAt(index + 1)

    if (inLineComment) {
      if (char === '\n') {
        inLineComment = false
        result += char
      }
      continue
    }

    if (inBlockComment) {
      if (char === '*' && next === '/') {
        inBlockComment = false
        index += 1
      }
      continue
    }

    if (inString) {
      result += char
      if (char === '\\') {
        result += text.charAt(index + 1)
        index += 1
        continue
      }
      if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
      result += char
      continue
    }

    if (char === '/' && next === '/') {
      inLineComment = true
      index += 1
      continue
    }

    if (char === '/' && next === '*') {
      inBlockComment = true
      index += 1
      continue
    }

    result += char
  }

  return result.replace(/,\s*([}\]])/g, '$1')
}
