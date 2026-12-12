import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { readTextFile, resolveWithin, sha256, toPosixPath } from './fs-utils.js'
import { resolveItems } from './registry.js'
import type { Registry, RegistryFile } from './types.js'

export type DiffStatus = 'identical' | 'changed' | 'missing'

export interface DiffEntry {
  path: string
  status: DiffStatus
  items: string[]
}

export interface DiffResult {
  version: string
  items: string[]
  entries: DiffEntry[]
}

interface MergedFile {
  file: RegistryFile
  items: string[]
}

function mergedFiles(
  registry: Registry,
  requested: string[],
): { items: string[]; files: Map<string, MergedFile> } {
  const resolved = resolveItems(registry, requested)
  const files = new Map<string, MergedFile>()

  for (const item of resolved) {
    for (const file of item.files) {
      const current = files.get(file.path)
      if (current) {
        if (current.file.hash !== file.hash) {
          throw new Error(
            `El registro declara ${file.path} con contenido distinto entre elementos.`,
          )
        }
        current.items.push(item.name)
      } else {
        files.set(file.path, { file, items: [item.name] })
      }
    }
  }

  return { items: resolved.map((item) => item.name), files }
}

export function diffItems(
  appDir: string,
  registry: Registry,
  requested: string[],
): DiffResult {
  const merged = mergedFiles(registry, requested)
  const entries: DiffEntry[] = []

  for (const [path, entry] of [...merged.files.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const target = resolveWithin(appDir, path)
    const local = readTextFile(target)

    entries.push({
      path,
      status:
        local === null
          ? 'missing'
          : sha256(local) === entry.file.hash
            ? 'identical'
            : 'changed',
      items: entry.items,
    })
  }

  return {
    version: registry.version,
    items: merged.items,
    entries,
  }
}

/**
 * Writes the catalog copy of the requested closure into a new directory.
 * Existing files are never overwritten; a later collision aborts the export.
 */
export function exportProposal(
  appDir: string,
  registry: Registry,
  requested: string[],
  exportDir: string,
): string[] {
  const merged = mergedFiles(registry, requested)
  const destinationRoot = resolve(exportDir)

  for (const path of merged.files.keys()) {
    const target = resolve(destinationRoot, path)
    const relativeTarget = relative(destinationRoot, target)
    if (
      relativeTarget.startsWith('..') ||
      resolveWithin(destinationRoot, path) !== target
    ) {
      throw new Error(`La exportación escapa del destino: ${path}`)
    }
    if (existsSync(target)) {
      throw new Error(
        `No se exportó nada: ya existe ${toPosixPath(relative(appDir, target))}.`,
      )
    }
  }

  const written: string[] = []
  try {
    for (const path of [...merged.files.keys()].sort()) {
      const file = merged.files.get(path)
      if (!file) continue
      const target = resolve(destinationRoot, path)
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, file.file.content, { flag: 'wx' })
      written.push(path)
    }
  } catch (error) {
    for (const path of written) {
      rmSync(join(destinationRoot, path), { force: true })
    }
    throw error
  }

  return written
}
