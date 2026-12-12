import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import {
  assertNoSymlinkEscape,
  readTextFile,
  resolveWithin,
  sha256,
} from './fs-utils.js'
import { readConfig, readLock, readLockText } from './project.js'
import { resolveItems } from './registry.js'
import {
  LOCK_FILENAME,
  OPERATION_LOCK_FILENAME,
  type Registry,
  type RegistryFile,
  SCHEMA_VERSION,
} from './types.js'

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

function withOperationLock<T>(appDir: string, action: () => T): T {
  const lockPath = join(appDir, OPERATION_LOCK_FILENAME)

  try {
    closeSync(openSync(lockPath, 'wx'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new Error(
        `Otra operación del CLI está en curso (${OPERATION_LOCK_FILENAME}). ` +
          'Si no hay ningún proceso activo, elimina ese archivo y reintenta.',
      )
    }
    throw error
  }

  try {
    return action()
  } finally {
    if (existsSync(lockPath)) {
      unlinkSync(lockPath)
    }
  }
}

function writePlan(appDir: string, plan: InstallPlan): ApplySummary {
  const summary: ApplySummary = {
    created: [],
    updated: [],
    unchanged: [],
    adopted: [],
  }
  const restore: { target: string; content: string }[] = []
  const createdDirs: string[] = []
  const temporaryLockPath = join(appDir, `.${LOCK_FILENAME}.${process.pid}.tmp`)

  try {
    for (const file of plan.files) {
      const target = resolveWithin(appDir, file.path)

      if (file.status === 'create') {
        ensureDirectory(dirname(target), createdDirs)
        writeFileSync(target, file.content, { flag: 'wx' })
        summary.created.push(file.path)
        continue
      }

      if (file.status === 'update') {
        const current = readTextFile(target)
        if (current === null || sha256(current) !== file.previousHash) {
          throw new Error(
            `${file.path} cambió durante la operación; no se sobrescribió.`,
          )
        }
        restore.push({ target, content: current })
        writeFileSync(target, file.content)
        summary.updated.push(file.path)
        continue
      }

      if (file.status === 'adopt') {
        summary.adopted.push(file.path)
      } else {
        summary.unchanged.push(file.path)
      }
    }

    writeLock(appDir, plan, temporaryLockPath)
  } catch (error) {
    for (const entry of [...restore].reverse()) {
      writeFileSync(entry.target, entry.content)
    }
    for (const path of [...summary.created].reverse()) {
      unlinkIfPresent(resolveWithin(appDir, path))
    }
    for (const directory of createdDirs.reverse()) {
      try {
        rmdirSync(directory)
      } catch {
        // Only empty directories created by this operation are removed.
      }
    }
    unlinkIfPresent(temporaryLockPath)
    throw error
  }

  unlinkIfPresent(temporaryLockPath)
  return summary
}

function writeLock(
  appDir: string,
  plan: InstallPlan,
  temporaryLockPath: string,
): void {
  const lock = readLock(appDir)
  const nextItems: Record<
    string,
    { version: string; files: Record<string, string> }
  > = {}

  for (const [name, entry] of Object.entries(lock.items)) {
    nextItems[name] = { version: entry.version, files: { ...entry.files } }
  }

  const plannedHashes = new Map(
    plan.files.map((file) => [file.path, file.hash]),
  )

  for (const name of plan.items) {
    const files: Record<string, string> = {}
    for (const file of plan.files) {
      if (file.items.includes(name)) {
        files[file.path] = file.hash
      }
    }
    nextItems[name] = { version: plan.version, files }
  }

  // A shared file can change while updating only one of its owners. Keep every
  // installed entry that records that path consistent with the copy on disk.
  for (const [name, entry] of Object.entries(nextItems)) {
    if (plan.items.includes(name)) {
      continue
    }
    const files = { ...entry.files }
    let changed = false
    for (const [path, hash] of Object.entries(files)) {
      const planned = plannedHashes.get(path)
      if (planned !== undefined && planned !== hash) {
        files[path] = planned
        changed = true
      }
    }
    if (changed) {
      nextItems[name] = { ...entry, files }
    }
  }

  const serialized = `${JSON.stringify(
    { schemaVersion: SCHEMA_VERSION, items: nextItems },
    null,
    2,
  )}\n`

  const previous = readLockText(appDir)
  if (previous === serialized) {
    return
  }

  writeFileSync(temporaryLockPath, serialized)
  renameSync(temporaryLockPath, join(appDir, LOCK_FILENAME))
}

function ensureDirectory(directory: string, createdDirs: string[]): void {
  const missing: string[] = []
  let probe = directory

  while (!existsSync(probe)) {
    missing.push(probe)
    const parent = dirname(probe)
    if (parent === probe) {
      break
    }
    probe = parent
  }

  mkdirSync(directory, { recursive: true })
  createdDirs.push(...missing.reverse())
}

function unlinkIfPresent(path: string): void {
  try {
    unlinkSync(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error
    }
  }
}
