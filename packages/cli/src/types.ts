export interface RegistryFile {
  path: string
  hash: string
  content: string
}

export interface RegistryItem {
  name: string
  layer: string
  requires: string[]
  dependencies: Record<string, string>
  files: RegistryFile[]
}

export interface Registry {
  schemaVersion: 1
  name: string
  version: string
  items: Record<string, RegistryItem>
  base: Record<string, RegistryFile>
}

export interface UiLocalConfig {
  schemaVersion: 1
  srcDir: string
  alias: string
  tokensFile: string
}

export interface LockEntry {
  version: string
  files: Record<string, string>
}

export interface UiLocalLock {
  schemaVersion: 1
  items: Record<string, LockEntry>
}

export const SCHEMA_VERSION = 1 as const
export const CONFIG_FILENAME = 'ui-local.json'
export const LOCK_FILENAME = 'ui-local.lock.json'
export const OPERATION_LOCK_FILENAME = 'ui-local.operation.lock'
