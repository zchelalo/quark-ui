import {
  assertNoSymlinkEscape,
  readTextFile,
  resolveWithin,
  sha256,
} from './fs-utils.js'
import { writePlan } from './install-write.js'
import { readConfig, readLock, withOperationLock } from './project.js'
import { resolveItems } from './registry.js'
import { LOCK_FILENAME, type Registry, type RegistryFile } from './types.js'

export type InstallStatus = 'create' | 'unchanged' | 'update' | 'adopt'
export type ConflictReason = 'foreign' | 'modified' | 'missing'

export interface PlannedFile {
  path: string
  status: InstallStatus
  hash: string
  content: string
  items: string[]
  previousHash?: string
}

export interface InstallConflict {
  path: string
  reason: ConflictReason
  items: string[]
}

export interface InstallPlan {
  version: string
  items: string[]
  files: PlannedFile[]
  conflicts: InstallConflict[]
  dependencies: Record<string, string>
}

export interface ApplySummary {
  created: string[]
  updated: string[]
  unchanged: string[]
  adopted: string[]
}

export interface InstallResult {
  plan: InstallPlan
  summary: ApplySummary | null
  conflicts: InstallConflict[]
}

interface MergedFile {
  file: RegistryFile
  items: string[]
}

export function planInstall(
  appDir: string,
  registry: Registry,
  requested: string[],
): InstallPlan {
  const config = readConfig(appDir)
  const resolved = resolveItems(registry, requested)
  const lock = readLock(appDir)

  const merged = new Map<string, MergedFile>()
  const dependencies: Record<string, string> = {}

  for (const item of resolved) {
    for (const [dependency, version] of Object.entries(item.dependencies)) {
      const previous = dependencies[dependency]
      if (previous !== undefined && previous !== version) {
        throw new Error(
          `Dependencias incompatibles para ${dependency}: ${previous} y ${version}.`,
        )
      }
      dependencies[dependency] = version
    }

    for (const file of item.files) {
      if (!file.path.startsWith(`${config.srcDir}/`)) {
        throw new Error(
          `El registro intenta escribir ${file.path}, fuera de ${config.srcDir}/.`,
        )
      }

      const current = merged.get(file.path)
      if (current) {
        if (current.file.hash !== file.hash) {
          throw new Error(
            `El registro declara ${file.path} con contenido distinto entre elementos.`,
          )
        }
        current.items.push(item.name)
      } else {
        merged.set(file.path, { file, items: [item.name] })
      }
    }
  }

  const lockHashes = new Map<string, string>()
  for (const entry of Object.values(lock.items)) {
    for (const [path, hash] of Object.entries(entry.files)) {
      const previous = lockHashes.get(path)
      if (previous !== undefined && previous !== hash) {
        throw new Error(
          `${LOCK_FILENAME} registra hashes contradictorios para ${path}.`,
        )
      }
      lockHashes.set(path, hash)
    }
  }

  const files: PlannedFile[] = []
  const conflicts: InstallConflict[] = []

  for (const [path, entry] of [...merged.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const target = resolveWithin(appDir, path)
    assertNoSymlinkEscape(appDir, target)

    const existing = readTextFile(target)
    const lockedHash = lockHashes.get(path)

    if (existing === null) {
      if (lockedHash !== undefined) {
        conflicts.push({ path, reason: 'missing', items: entry.items })
      } else {
        files.push({
          path,
          status: 'create',
          hash: entry.file.hash,
          content: entry.file.content,
          items: entry.items,
        })
      }
      continue
    }

    const existingHash = sha256(existing)

    if (lockedHash === undefined) {
      if (existingHash === entry.file.hash) {
        files.push({
          path,
          status: 'adopt',
          hash: entry.file.hash,
          content: entry.file.content,
          items: entry.items,
        })
      } else {
        conflicts.push({ path, reason: 'foreign', items: entry.items })
      }
      continue
    }

    if (existingHash !== lockedHash) {
      conflicts.push({ path, reason: 'modified', items: entry.items })
      continue
    }

    if (existingHash === entry.file.hash) {
      files.push({
        path,
        status: 'unchanged',
        hash: entry.file.hash,
        content: entry.file.content,
        items: entry.items,
        previousHash: existingHash,
      })
    } else {
      files.push({
        path,
        status: 'update',
        hash: entry.file.hash,
        content: entry.file.content,
        items: entry.items,
        previousHash: existingHash,
      })
    }
  }

  return {
    version: registry.version,
    items: resolved.map((item) => item.name),
    files,
    conflicts,
    dependencies,
  }
}

export function installItems(
  appDir: string,
  registry: Registry,
  requested: string[],
): InstallResult {
  return withOperationLock(appDir, () => {
    const plan = planInstall(appDir, registry, requested)

    if (plan.conflicts.length > 0) {
      return { plan, summary: null, conflicts: plan.conflicts }
    }

    return {
      plan,
      summary: writePlan(appDir, plan),
      conflicts: [],
    }
  })
}
