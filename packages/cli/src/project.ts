import {
  closeSync,
  existsSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import {
  assertNoSymlinkEscape,
  assertSafeRelativePath,
  readTextFile,
  resolveWithin,
} from './fs-utils.js'
import {
  CONFIG_FILENAME,
  LOCK_FILENAME,
  type LockEntry,
  OPERATION_LOCK_FILENAME,
  SCHEMA_VERSION,
  type UiLocalConfig,
  type UiLocalLock,
} from './types.js'

export function readConfig(appDir: string): UiLocalConfig {
  const raw = readTextFile(join(appDir, CONFIG_FILENAME))

  if (raw === null) {
    throw new Error(
      `No existe ${CONFIG_FILENAME}. Ejecuta \`quark-ui init --configure\` en la aplicación antes de añadir componentes.`,
    )
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error(`${CONFIG_FILENAME} no contiene JSON válido.`)
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    (parsed as { schemaVersion?: unknown }).schemaVersion !== SCHEMA_VERSION
  ) {
    throw new Error(
      `${CONFIG_FILENAME} tiene un schemaVersion no compatible. Vuelve a ejecutar init.`,
    )
  }

  const config = parsed as Partial<UiLocalConfig>

  if (
    typeof config.srcDir !== 'string' ||
    typeof config.alias !== 'string' ||
    typeof config.tokensFile !== 'string'
  ) {
    throw new Error(`${CONFIG_FILENAME} está incompleto.`)
  }

  assertSafeRelativePath(config.tokensFile)
  const tokensTarget = resolveWithin(appDir, config.tokensFile)
  assertNoSymlinkEscape(appDir, tokensTarget)
  assertSafeRelativePath(config.srcDir)
  const srcTarget = resolveWithin(appDir, config.srcDir)
  assertNoSymlinkEscape(appDir, srcTarget)

  return {
    schemaVersion: SCHEMA_VERSION,
    srcDir: config.srcDir,
    alias: config.alias,
    tokensFile: config.tokensFile,
  }
}

export function configExists(appDir: string): boolean {
  return existsSync(join(appDir, CONFIG_FILENAME))
}

export function writeConfig(appDir: string, config: UiLocalConfig): boolean {
  const target = join(appDir, CONFIG_FILENAME)
  const serialized = `${JSON.stringify(config, null, 2)}\n`
  const existing = readTextFile(target)

  if (existing === serialized) {
    return false
  }

  writeFileSync(target, serialized)
  return true
}

export function readLock(appDir: string): UiLocalLock {
  const raw = readTextFile(join(appDir, LOCK_FILENAME))

  if (raw === null) {
    return { schemaVersion: SCHEMA_VERSION, items: {} }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error(
      `${LOCK_FILENAME} no contiene JSON válido; no se escribió nada.`,
    )
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    (parsed as { schemaVersion?: unknown }).schemaVersion !== SCHEMA_VERSION
  ) {
    throw new Error(
      `${LOCK_FILENAME} tiene un schemaVersion no compatible; no se escribió nada.`,
    )
  }

  const items = (parsed as { items?: unknown }).items
  if (typeof items !== 'object' || items === null || Array.isArray(items)) {
    throw new Error(`${LOCK_FILENAME} no contiene items válidos.`)
  }

  const normalizedItems: Record<string, LockEntry> = {}

  for (const [name, value] of Object.entries(items)) {
    if (
      typeof value !== 'object' ||
      value === null ||
      typeof (value as LockEntry).version !== 'string' ||
      typeof (value as LockEntry).files !== 'object' ||
      (value as LockEntry).files === null
    ) {
      throw new Error(`${LOCK_FILENAME} tiene una entrada inválida: ${name}.`)
    }

    const files: Record<string, string> = {}
    for (const [path, hash] of Object.entries((value as LockEntry).files)) {
      assertSafeRelativePath(path)
      if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)) {
        throw new Error(`${LOCK_FILENAME} tiene un hash inválido para ${path}.`)
      }
      files[path] = hash
    }

    normalizedItems[name] = {
      version: (value as LockEntry).version,
      files,
    }
  }

  return { schemaVersion: SCHEMA_VERSION, items: normalizedItems }
}

export function readLockText(appDir: string): string | null {
  const path = join(appDir, LOCK_FILENAME)
  if (!existsSync(path)) {
    return null
  }
  return readFileSync(path, 'utf8')
}

export function withOperationLock<T>(appDir: string, action: () => T): T {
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
