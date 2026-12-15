import { createHash } from 'node:crypto'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface ItemDeclaration {
  name: string
  layer: string
  files: string[]
  requires?: string[]
  dependencies?: Record<string, string>
}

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

export const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const srcDir = join(rootDir, 'src')
export const declarationsDir = join(rootDir, 'registry/items')
export const outputDir = join(rootDir, 'packages/cli/dist/registry')

export const allowedBareImports = new Set([
  'react',
  'react-dom',
  'react/jsx-runtime',
])

export const forbiddenArtifactPatterns: { label: string; pattern: RegExp }[] = [
  { label: 'una ruta absoluta del equipo', pattern: /\/home\// },
  { label: 'el documento de planificación', pattern: /plan-ui-local/i },
  { label: 'el nombre de un producto de referencia', pattern: /neuraclinic/i },
  { label: 'el nombre de un producto de referencia', pattern: /comledge/i },
]

export function toPosix(path: string): string {
  return path.split(sep).join('/')
}

export function sha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex')
}

export function fail(message: string): never {
  throw new Error(`[registry] ${message}`)
}
