import type { PackageManager } from './init.js'

export interface ParsedArgs {
  positional: string[]
  cwd?: string
  dryRun: boolean
  noInstall: boolean
  configure: boolean
  exportDir?: string
}

export const helpText = `quark-ui · componentes React que viven en tu proyecto

Uso:
  quark-ui init [--configure] [--dry-run] [--cwd <ruta>]
  quark-ui add <elemento...> [--dry-run] [--no-install] [--cwd <ruta>]
  quark-ui update <elemento...> [--dry-run] [--no-install] [--cwd <ruta>]
  quark-ui list [--cwd <ruta>]
  quark-ui diff <elemento...> [--export <carpeta>] [--cwd <ruta>]
  quark-ui doctor [--cwd <ruta>]
  quark-ui --version

Opciones:
  --cwd <ruta>   Ejecuta sobre otra carpeta de aplicación (por ejemplo apps/web).
  --configure    Prepara el alias @/ y el import de tokens en una app Vite.
  --dry-run      Muestra el plan sin escribir archivos ni instalar paquetes.
  --no-install   Deja las dependencias npm como paso manual.
  --export <dir> Copia la propuesta del catálogo para fusión manual.
`

export function parseArgs(argv: string[]): ParsedArgs {
  const parsed: ParsedArgs = {
    positional: [],
    dryRun: false,
    noInstall: false,
    configure: false,
  }

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]

    if (argument === undefined) {
      continue
    }

    if (argument === '--dry-run') {
      parsed.dryRun = true
      continue
    }

    if (argument === '--no-install') {
      parsed.noInstall = true
      continue
    }

    if (argument === '--configure') {
      parsed.configure = true
      continue
    }

    if (argument === '--cwd' || argument === '--export') {
      const value = argv[index + 1]
      if (value === undefined) {
        throw new Error(`${argument} necesita una ruta.`)
      }
      if (argument === '--cwd') {
        parsed.cwd = value
      } else {
        parsed.exportDir = value
      }
      index += 1
      continue
    }

    if (argument.startsWith('--cwd=')) {
      parsed.cwd = argument.slice('--cwd='.length)
      continue
    }

    if (argument.startsWith('--export=')) {
      parsed.exportDir = argument.slice('--export='.length)
      continue
    }

    if (argument.startsWith('-')) {
      throw new Error(`Opción desconocida: ${argument}`)
    }

    parsed.positional.push(argument)
  }

  return parsed
}

export function installCommand(manager: PackageManager): string {
  switch (manager) {
    case 'pnpm':
      return 'pnpm add'
    case 'yarn':
      return 'yarn add'
    case 'bun':
      return 'bun add'
    default:
      return 'npm install'
  }
}

export function describeManager(manager: PackageManager): string {
  return manager === 'npm' ? 'npm' : manager
}
