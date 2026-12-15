import { resolve } from 'node:path'
import type { ParsedArgs } from './command-args.js'
import { diffItems, exportProposal } from './diff.js'
import { runDoctor } from './doctor.js'
import { readTextFile, resolveWithin, sha256 } from './fs-utils.js'
import { readLock } from './project.js'
import type { Registry, UiLocalLock } from './types.js'

export function runList(
  appDir: string,
  registry: Registry,
  out: (message: string) => void,
  err: (message: string) => void,
): number {
  let lock: UiLocalLock
  try {
    lock = readLock(appDir)
  } catch (error) {
    err(error instanceof Error ? error.message : String(error))
    return 1
  }

  for (const name of Object.keys(registry.items).sort()) {
    const item = registry.items[name]
    if (!item) {
      continue
    }
    const entry = lock.items[name]

    if (!entry) {
      out(`  ${name.padEnd(18)} ${item.layer.padEnd(10)} no instalado`)
      continue
    }

    let modified = 0
    let missing = 0
    for (const [path, hash] of Object.entries(entry.files)) {
      const content = readTextFile(resolveWithin(appDir, path))
      if (content === null) {
        missing += 1
      } else if (sha256(content) !== hash) {
        modified += 1
      }
    }

    const state =
      missing > 0
        ? `${missing} ausentes`
        : modified > 0
          ? `${modified} personalizados`
          : 'instalado'
    const version =
      entry.version === registry.version
        ? entry.version
        : `${entry.version} → ${registry.version}`
    out(`  ${name.padEnd(18)} ${item.layer.padEnd(10)} ${version} · ${state}`)
  }

  return 0
}

export function runDiff(
  appDir: string,
  registry: Registry,
  args: ParsedArgs,
  out: (message: string) => void,
  err: (message: string) => void,
): number {
  if (args.positional.length === 0) {
    err('Indica al menos un elemento: quark-ui diff button')
    return 1
  }

  const result = diffItems(appDir, registry, args.positional)
  out(`Diff · catálogo ${result.version} · ${result.items.join(', ')}`)

  const labels = {
    identical: 'sin cambios',
    changed: 'cambia',
    missing: 'falta',
  } as const

  for (const entry of result.entries) {
    const shared = entry.items.length > 1 ? ` (${entry.items.join(', ')})` : ''
    out(`  ${labels[entry.status].padEnd(12)} ${entry.path}${shared}`)
  }

  if (args.exportDir) {
    const exported = exportProposal(
      appDir,
      registry,
      args.positional,
      resolve(appDir, args.exportDir),
    )
    out(
      `Propuesta exportada: ${exported.length} archivos en ${args.exportDir}.`,
    )
  }

  return 0
}

export function runDoctorCommand(
  appDir: string,
  registry: Registry,
  out: (message: string) => void,
): number {
  const result = runDoctor(appDir, registry)

  for (const check of result.checks) {
    out(`  ${check.level.padEnd(8)} ${check.message}`)
  }

  out(
    `Doctor: ${result.errors.length} errores, ${result.warnings.length} avisos.`,
  )
  return result.errors.length > 0 ? 1 : 0
}
