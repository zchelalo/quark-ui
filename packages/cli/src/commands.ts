import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  installDependencies,
  type ManifestSnapshot,
  missingDependencies,
  restoreManifests,
  snapshotManifests,
} from './dependencies.js'
import { diffItems, exportProposal } from './diff.js'
import { runDoctor } from './doctor.js'
import { readTextFile, resolveWithin, sha256 } from './fs-utils.js'
import {
  detectPackageManager,
  initProject,
  type PackageManager,
} from './init.js'
import {
  type InstallConflict,
  type InstallPlan,
  type InstallResult,
  type InstallStatus,
  installItems,
  planInstall,
} from './install.js'
import { readLock } from './project.js'
import { loadRegistry } from './registry.js'
import { CONFIG_FILENAME, type Registry, type UiLocalLock } from './types.js'

export interface RunContext {
  cwd?: string
  registry?: Registry
  out?: (message: string) => void
  err?: (message: string) => void
}

interface ParsedArgs {
  positional: string[]
  cwd?: string
  dryRun: boolean
  noInstall: boolean
  configure: boolean
  exportDir?: string
}

const helpText = `quark-ui · componentes React que viven en tu proyecto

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

const statusLabels: Record<InstallStatus, string> = {
  create: 'crear',
  unchanged: 'sin cambios',
  update: 'actualizar',
  adopt: 'reutilizar',
}

const conflictLabels: Record<InstallConflict['reason'], string> = {
  foreign: 'archivo ajeno al registro',
  modified: 'modificado localmente',
  missing: 'registrado pero ausente',
}

export function runCli(argv: string[], context: RunContext = {}): number {
  const out =
    context.out ?? ((message: string) => process.stdout.write(`${message}\n`))
  const err =
    context.err ?? ((message: string) => process.stderr.write(`${message}\n`))
  const baseCwd = context.cwd ?? process.cwd()

  const command = argv[0]

  if (
    !command ||
    command === '--help' ||
    command === '-h' ||
    command === 'help'
  ) {
    out(helpText.trimEnd())
    return 0
  }

  if (command === '--version' || command === '-v') {
    const packageJson = JSON.parse(
      readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    ) as { name: string; version: string }
    out(`${packageJson.name} ${packageJson.version}`)
    return 0
  }

  let args: ParsedArgs
  try {
    args = parseArgs(argv.slice(1))
  } catch (error) {
    err(error instanceof Error ? error.message : String(error))
    return 1
  }

  const commands = ['init', 'add', 'update', 'list', 'diff', 'doctor']
  if (!commands.includes(command)) {
    err(`Comando desconocido: ${command}.`)
    err(helpText.trimEnd())
    return 1
  }

  const appDir = resolve(baseCwd, args.cwd ?? '.')

  let registry: Registry
  try {
    registry = context.registry ?? loadRegistry()
  } catch (error) {
    err(error instanceof Error ? error.message : String(error))
    return 1
  }

  try {
    switch (command) {
      case 'init':
        return runInit(appDir, registry, args, out, err)
      case 'add':
        return runInstall(appDir, registry, args, out, err, 'add')
      case 'update':
        return runUpdate(appDir, registry, args, out, err)
      case 'list':
        return runList(appDir, registry, out, err)
      case 'diff':
        return runDiff(appDir, registry, args, out, err)
      case 'doctor':
        return runDoctorCommand(appDir, registry, out)
      default:
        return 1
    }
  } catch (error) {
    err(error instanceof Error ? error.message : String(error))
    return 1
  }
}

function runInit(
  appDir: string,
  registry: Registry,
  args: ParsedArgs,
  out: (message: string) => void,
  err: (message: string) => void,
): number {
  const tokens = registry.base.tokens?.content
  if (!tokens) {
    err('El registro empaquetado no incluye los tokens base.')
    return 1
  }

  const result = initProject(appDir, tokens, {
    configure: args.configure,
    dryRun: args.dryRun,
    typography: registry.items.text?.files.find(
      (file) => file.path === 'src/app/typography.css',
    )?.content,
  })

  if (args.dryRun) {
    out('Plan (dry run)')
  }

  for (const path of result.created) {
    out(`  crear       ${path}`)
  }
  for (const path of result.updated) {
    out(`  actualizar  ${path}`)
  }
  for (const path of result.unchanged) {
    out(`  sin cambios ${path}`)
  }

  for (const warning of result.warnings) {
    out(`aviso: ${warning}`)
  }
  for (const error of result.errors) {
    err(`error: ${error}`)
  }

  if (result.errors.length > 0) {
    out('Init no modificó ningún archivo. Corrige los errores y reintenta.')
    return 1
  }

  if (args.dryRun) {
    out('Dry run: no se escribió ningún archivo.')
    return 0
  }

  out(
    `Listo. ${CONFIG_FILENAME} configura ${registry.name} ${registry.version} con ${describeManager(
      detectPackageManager(appDir),
    )}.`,
  )
  out('Siguiente paso: quark-ui add card button')
  return 0
}

function runUpdate(
  appDir: string,
  registry: Registry,
  args: ParsedArgs,
  out: (message: string) => void,
  err: (message: string) => void,
): number {
  if (args.positional.length === 0) {
    err('Indica al menos un elemento: quark-ui update button')
    return 1
  }

  let lock: UiLocalLock
  try {
    lock = readLock(appDir)
  } catch (error) {
    err(error instanceof Error ? error.message : String(error))
    return 1
  }

  const notInstalled = args.positional.filter((name) => !lock.items[name])
  if (notInstalled.length > 0) {
    err(`No están instalados: ${notInstalled.join(', ')}.`)
    return 1
  }

  return runInstall(appDir, registry, args, out, err, 'update')
}

function runInstall(
  appDir: string,
  registry: Registry,
  args: ParsedArgs,
  out: (message: string) => void,
  err: (message: string) => void,
  mode: 'add' | 'update',
): number {
  if (args.positional.length === 0) {
    err('Indica al menos un elemento: quark-ui add card button')
    return 1
  }

  const plan = planInstall(appDir, registry, args.positional)

  if (plan.conflicts.length > 0) {
    printConflicts(plan, err)
    printConflictHint(mode, args.positional, err)
    return 2
  }

  printPlan(plan, args.dryRun, out, mode)
  const missing = missingDependencies(appDir, plan.dependencies)
  printDependencyPlan(missing, appDir, args.dryRun, args.noInstall, out)

  if (args.dryRun) {
    out('Dry run: no se escribió ningún archivo.')
    return 0
  }

  let manifests: ManifestSnapshot[] | null = null

  if (!args.noInstall && Object.keys(missing).length > 0) {
    manifests = snapshotManifests(appDir)
    const installed = installDependencies(
      appDir,
      missing,
      detectPackageManager(appDir),
    )

    if (installed.status !== 0) {
      restoreManifests(manifests)
      err(
        'No se pudo instalar las dependencias; se restauraron los manifiestos.',
      )
      err(installed.output)
      return 1
    }

    out(`Dependencias instaladas: ${installed.installed.join(', ')}.`)
  }

  let result: InstallResult
  try {
    result = installItems(appDir, registry, args.positional)
  } catch (error) {
    if (manifests) {
      restoreManifests(manifests)
      err(
        'La instalación falló; se restauraron los manifiestos. node_modules puede requerir sincronizarse.',
      )
    }
    throw error
  }

  if (result.conflicts.length > 0 || result.summary === null) {
    if (manifests) {
      restoreManifests(manifests)
    }
    printConflicts(result.plan, err)
    printConflictHint(mode, args.positional, err)
    return 2
  }

  const { summary } = result
  out(
    `Resultado: ${summary.created.length} creados, ` +
      `${summary.updated.length} actualizados, ` +
      `${summary.unchanged.length} sin cambios, ` +
      `${summary.adopted.length} reutilizados.`,
  )

  out(
    mode === 'update'
      ? 'Listo. Los archivos intactos se actualizaron; tus cambios se conservaron.'
      : 'Listo. Los archivos copiados son parte de tu aplicación.',
  )
  return 0
}

function printDependencyPlan(
  missing: Record<string, string>,
  appDir: string,
  dryRun: boolean,
  noInstall: boolean,
  out: (message: string) => void,
): void {
  const dependencies = Object.entries(missing)

  if (dependencies.length === 0) {
    out('Dependencias npm adicionales: ninguna.')
    return
  }

  const packages = dependencies
    .map(([name, version]) => `${name}@${version}`)
    .join(' ')
  const command = `${installCommand(detectPackageManager(appDir))} ${packages}`
  out(`Dependencias npm faltantes: ${packages}`)
  out(
    dryRun
      ? `Dry run: se instalarían con: ${command}`
      : noInstall
        ? `--no-install: instálalas manualmente con: ${command}`
        : `Instalando con: ${command}`,
  )
}

function printConflictHint(
  mode: 'add' | 'update',
  items: string[],
  err: (message: string) => void,
): void {
  if (mode === 'update') {
    err(
      `Exporta la propuesta con: quark-ui diff ${items.join(' ')} --export <carpeta>`,
    )
  }
}

function printPlan(
  plan: InstallPlan,
  dryRun: boolean,
  out: (message: string) => void,
  mode: 'add' | 'update' = 'add',
): void {
  const label = mode === 'update' ? 'Update' : 'Plan'
  out(
    `${dryRun ? `${label} (dry run)` : label} · catálogo ${plan.version} · ${plan.items.length} elementos`,
  )

  for (const file of plan.files) {
    const shared = file.items.length > 1 ? ` (${file.items.join(', ')})` : ''
    out(`  ${statusLabels[file.status].padEnd(12)} ${file.path}${shared}`)
  }
}

function printConflicts(
  plan: InstallPlan,
  err: (message: string) => void,
): void {
  err('Conflictos detectados; no se escribió nada:')
  for (const conflict of plan.conflicts) {
    err(
      `  ${conflict.path} · ${conflictLabels[conflict.reason]} (${conflict.items.join(', ')})`,
    )
  }
}

function runList(
  appDir: string,
  registry: Registry,
  out: (message: string) => void,
  err: (message: string) => void,
): number {
  let lock: UiLocalLock
  try {
    lock = readLock(appDir)
  } catch (error) {
    err(error instanceof Error ? error.message : String(error))
    return 1
  }

  for (const name of Object.keys(registry.items).sort()) {
    const item = registry.items[name]
    if (!item) {
      continue
    }
    const entry = lock.items[name]

    if (!entry) {
      out(`  ${name.padEnd(18)} ${item.layer.padEnd(10)} no instalado`)
      continue
    }

    let modified = 0
    let missing = 0
    for (const [path, hash] of Object.entries(entry.files)) {
      const content = readTextFile(resolveWithin(appDir, path))
      if (content === null) {
        missing += 1
      } else if (sha256(content) !== hash) {
        modified += 1
      }
    }

    const state =
      missing > 0
        ? `${missing} ausentes`
        : modified > 0
          ? `${modified} personalizados`
          : 'instalado'
    const version =
      entry.version === registry.version
        ? entry.version
        : `${entry.version} → ${registry.version}`
    out(`  ${name.padEnd(18)} ${item.layer.padEnd(10)} ${version} · ${state}`)
  }

  return 0
}

function runDiff(
  appDir: string,
  registry: Registry,
  args: ParsedArgs,
  out: (message: string) => void,
  err: (message: string) => void,
): number {
  if (args.positional.length === 0) {
    err('Indica al menos un elemento: quark-ui diff button')
    return 1
  }

  const result = diffItems(appDir, registry, args.positional)
  out(`Diff · catálogo ${result.version} · ${result.items.join(', ')}`)

  const labels = {
    identical: 'sin cambios',
    changed: 'cambia',
    missing: 'falta',
  } as const

  for (const entry of result.entries) {
    const shared = entry.items.length > 1 ? ` (${entry.items.join(', ')})` : ''
    out(`  ${labels[entry.status].padEnd(12)} ${entry.path}${shared}`)
  }

  if (args.exportDir) {
    const exported = exportProposal(
      appDir,
      registry,
      args.positional,
      resolve(appDir, args.exportDir),
    )
    out(
      `Propuesta exportada: ${exported.length} archivos en ${args.exportDir}.`,
    )
  }

  return 0
}

function runDoctorCommand(
  appDir: string,
  registry: Registry,
  out: (message: string) => void,
): number {
  const result = runDoctor(appDir, registry)

  for (const check of result.checks) {
    out(`  ${check.level.padEnd(8)} ${check.message}`)
  }

  out(
    `Doctor: ${result.errors.length} errores, ${result.warnings.length} avisos.`,
  )
  return result.errors.length > 0 ? 1 : 0
}

function parseArgs(argv: string[]): ParsedArgs {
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

function installCommand(manager: PackageManager): string {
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

function describeManager(manager: PackageManager): string {
  return manager === 'npm' ? 'npm' : manager
}
