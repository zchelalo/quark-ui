import { join, relative } from 'node:path'
import { applyEdits, modify } from 'jsonc-parser'
import {
  findTsconfigs,
  hasAlias,
  hasAliasText,
  stripJsonComments,
} from './app-config.js'
import { readTextFile, toPosixPath } from './fs-utils.js'
import type { SetupPlan } from './setup.js'

export const TS_ALIAS_SNIPPET = `"compilerOptions": {
  "baseUrl": ".",
  "paths": { "@/*": ["./src/*"] }
}`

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
  const compilerOptions = parsed?.compilerOptions
  if (typeof compilerOptions !== 'object' || compilerOptions === null) {
    return null
  }
  const paths = (compilerOptions as { paths?: unknown }).paths
  if (typeof paths !== 'object' || paths === null) {
    return null
  }
  const target = (paths as Record<string, unknown>)['@/*']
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
  const plan: SetupPlan = {
    changes: [],
    errors: [],
    warnings: [],
    unchanged: [],
  }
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
