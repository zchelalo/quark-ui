import { installCommand } from './command-args.js'
import { detectPackageManager } from './init.js'
import type { InstallConflict, InstallPlan, InstallStatus } from './install.js'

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

export function printDependencyPlan(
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

export function printConflictHint(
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

export function printPlan(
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

export function printConflicts(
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
