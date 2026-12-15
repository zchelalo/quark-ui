import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  describeManager,
  helpText,
  type ParsedArgs,
  parseArgs,
} from './command-args.js'
import { runDiff, runDoctorCommand, runList } from './command-inspect.js'
import {
  printConflictHint,
  printConflicts,
  printDependencyPlan,
  printPlan,
} from './command-output.js'
import {
  installDependencies,
  type ManifestSnapshot,
  missingDependencies,
  restoreManifests,
  snapshotManifests,
} from './dependencies.js'
import { detectPackageManager, initProject } from './init.js'
import { type InstallResult, installItems, planInstall } from './install.js'
import { readLock } from './project.js'
import { loadRegistry } from './registry.js'
import { CONFIG_FILENAME, type Registry, type UiLocalLock } from './types.js'

export interface RunContext {
  cwd?: string
  registry?: Registry
  out?: (message: string) => void
  err?: (message: string) => void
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
