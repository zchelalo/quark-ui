import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { readTextFile } from './fs-utils.js'
import type { PackageManager } from './init.js'

interface PackageJsonShape {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
}

export interface DependencyInstallResult {
  installed: string[]
  status: number
  output: string
}

export interface ManifestSnapshot {
  path: string
  content: Buffer | null
}

const manifestFiles = [
  'package.json',
  'package-lock.json',
  'npm-shrinkwrap.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lock',
  'bun.lockb',
]

export function missingDependencies(
  appDir: string,
  dependencies: Record<string, string>,
): Record<string, string> {
  const raw = readTextFile(join(appDir, 'package.json'))
  if (raw === null) {
    return { ...dependencies }
  }

  let packageJson: PackageJsonShape
  try {
    packageJson = JSON.parse(raw) as PackageJsonShape
  } catch {
    return { ...dependencies }
  }

  const installed = {
    ...packageJson.peerDependencies,
    ...packageJson.devDependencies,
    ...packageJson.dependencies,
  }

  return Object.fromEntries(
    Object.entries(dependencies).filter(([name]) => !installed[name]),
  )
}

export function installDependencies(
  appDir: string,
  dependencies: Record<string, string>,
  manager: PackageManager,
): DependencyInstallResult {
  const packageSpecs = Object.entries(dependencies).map(
    ([name, version]) => `${name}@${version}`,
  )

  if (packageSpecs.length === 0) {
    return { installed: [], status: 0, output: '' }
  }

  const command = manager === 'npm' ? 'npm' : manager
  const args =
    manager === 'npm'
      ? [
          'install',
          '--no-audit',
          '--no-fund',
          '--loglevel=error',
          ...packageSpecs,
        ]
      : ['add', ...packageSpecs]

  const result = spawnSync(command, args, {
    cwd: appDir,
    encoding: 'utf8',
    env: process.env,
  })

  return {
    installed: Object.keys(dependencies),
    status: result.status ?? 1,
    output: [result.error?.message, result.stdout, result.stderr]
      .filter(Boolean)
      .join('\n')
      .trim(),
  }
}

const lockFiles = [
  'package-lock.json',
  'npm-shrinkwrap.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lock',
  'bun.lockb',
]

function manifestDirectories(appDir: string): string[] {
  const directories = [appDir]
  const hasOwnLock = lockFiles.some((file) => existsSync(join(appDir, file)))

  if (hasOwnLock) {
    return directories
  }

  let current = appDir
  while (true) {
    const parent = dirname(current)
    if (parent === current) {
      break
    }
    current = parent
    if (
      existsSync(join(current, 'pnpm-workspace.yaml')) ||
      lockFiles.some((file) => existsSync(join(current, file)))
    ) {
      directories.push(current)
      break
    }
  }

  return directories
}

export function snapshotManifests(appDir: string): ManifestSnapshot[] {
  const snapshots = new Map<string, ManifestSnapshot>()

  for (const directory of manifestDirectories(appDir)) {
    for (const file of manifestFiles) {
      const path = join(directory, file)
      if (existsSync(path)) {
        snapshots.set(path, { path, content: readFileSync(path) })
      } else if (lockFiles.includes(file)) {
        snapshots.set(path, { path, content: null })
      }
    }
  }

  return [...snapshots.values()]
}

export function restoreManifests(snapshots: ManifestSnapshot[]): void {
  for (const snapshot of snapshots) {
    if (snapshot.content === null) {
      if (existsSync(snapshot.path)) {
        unlinkSync(snapshot.path)
      }
    } else {
      writeFileSync(snapshot.path, snapshot.content)
    }
  }
}
