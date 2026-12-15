import {
  existsSync,
  mkdirSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { readTextFile, resolveWithin, sha256 } from './fs-utils.js'
import type { ApplySummary, InstallPlan } from './install.js'
import { readLock, readLockText } from './project.js'
import { LOCK_FILENAME, SCHEMA_VERSION } from './types.js'

export function writePlan(appDir: string, plan: InstallPlan): ApplySummary {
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
