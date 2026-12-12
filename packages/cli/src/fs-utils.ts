import { createHash } from 'node:crypto'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export function sha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex')
}

export function readTextFile(path: string): string | null {
  try {
    return readFileSync(path, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null
    }
    throw error
  }
}

export function toPosixPath(path: string): string {
  return path.split(sep).join('/')
}

export function assertSafeRelativePath(path: string): void {
  if (
    path.length === 0 ||
    path.includes('\\') ||
    path.startsWith('/') ||
    /^[a-zA-Z]:/.test(path)
  ) {
    throw new Error(`Ruta no permitida: ${path}`)
  }

  const segments = path.split('/')
  if (
    segments.some(
      (segment) => segment === '' || segment === '.' || segment === '..',
    )
  ) {
    throw new Error(`Ruta no permitida: ${path}`)
  }
}

export function resolveWithin(rootDir: string, path: string): string {
  assertSafeRelativePath(path)

  const resolvedRoot = resolve(rootDir)
  const target = resolve(resolvedRoot, path)
  const relativeTarget = relative(resolvedRoot, target)

  if (
    relativeTarget.length === 0 ||
    relativeTarget.startsWith('..') ||
    isAbsolute(relativeTarget)
  ) {
    throw new Error(`La ruta escapa del destino: ${path}`)
  }

  return target
}

/**
 * Rejects targets that resolve outside the app through an existing symlink.
 * Missing targets are checked through their nearest existing ancestor.
 */
export function assertNoSymlinkEscape(rootDir: string, target: string): void {
  const realRoot = realpathSync(rootDir)
  let probe = target

  while (!existsSync(probe)) {
    const parent = dirname(probe)
    if (parent === probe) {
      throw new Error(`No se pudo comprobar el destino: ${target}`)
    }
    probe = parent
  }

  const realProbe = realpathSync(probe)
  const relativeProbe = relative(realRoot, realProbe)

  const escapes =
    relativeProbe.length > 0 &&
    (relativeProbe.startsWith('..') || isAbsolute(relativeProbe))

  if (escapes) {
    throw new Error(
      `El destino ${toPosixPath(relative(rootDir, target))} escapa de la aplicación mediante un enlace simbólico.`,
    )
  }
}

export function joinPath(rootDir: string, path: string): string {
  return join(rootDir, path)
}
