import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { readTextFile } from './fs-utils.js'
import type { SetupPlan } from './setup.js'
import { analyzeViteSource } from './vite-config-analysis.js'
import { importsFileUrlToPath, parse } from './vite-config-ast.js'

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
