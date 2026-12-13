import { existsSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { findTsconfigs, hasAlias } from './app-config.js'
import { missingDependencies } from './dependencies.js'
import { readTextFile, resolveWithin, sha256 } from './fs-utils.js'
import { collectDeclarations } from './init.js'
import { readConfig, readLock } from './project.js'
import { inspectTokenImports } from './setup.js'
import type { Registry, UiLocalConfig, UiLocalLock } from './types.js'
import { diagnoseTypography } from './typography.js'
import { inspectViteAlias } from './vite-config.js'

export type DoctorLevel = 'ok' | 'warning' | 'error'

export interface DoctorCheck {
  level: DoctorLevel
  message: string
}

export interface DoctorResult {
  checks: DoctorCheck[]
  errors: string[]
  warnings: string[]
}

function importCandidates(appDir: string, srcDir: string, specifier: string) {
  const base = join(appDir, srcDir, specifier.slice(2))
  return [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.css`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]
}

export function runDoctor(appDir: string, registry: Registry): DoctorResult {
  const checks: DoctorCheck[] = []
  const errors: string[] = []
  const warnings: string[] = []

  const add = (level: DoctorLevel, message: string) => {
    checks.push({ level, message })
    if (level === 'error') errors.push(message)
    if (level === 'warning') warnings.push(message)
  }

  let config: UiLocalConfig | null = null
  try {
    config = readConfig(appDir)
    add('ok', `ui-local.json · src=${config.srcDir}, alias=${config.alias}`)
  } catch (error) {
    add('error', error instanceof Error ? error.message : String(error))
  }

  const srcDir = config?.srcDir ?? 'src'
  const srcPath = join(appDir, srcDir)
  if (existsSync(srcPath) && statSync(srcPath).isDirectory()) {
    add('ok', `Carpeta ${srcDir}/ encontrada.`)
  } else {
    add('error', `Falta la carpeta ${srcDir}/.`)
  }

  const tsconfigs = findTsconfigs(appDir)
  if (tsconfigs.length === 0) {
    add('error', 'No se encontró tsconfig.json.')
  } else if (tsconfigs.some((file) => hasAlias(file))) {
    add('ok', 'Alias @/ configurado en TypeScript.')
  } else {
    add('error', 'El alias @/ no está configurado en TypeScript.')
  }

  const viteAlias = inspectViteAlias(appDir, srcDir)
  if (viteAlias.status === 'ok') {
    add('ok', 'Alias @/ configurado en Vite.')
  } else if (viteAlias.status === 'missing') {
    add('warning', 'No se detectó el alias @/ en la configuración de Vite.')
  } else if (viteAlias.status === 'no-config') {
    add('warning', 'No se encontró vite.config.ts.')
  } else {
    add(
      'warning',
      viteAlias.message ?? 'No se pudo verificar el alias @/ en Vite.',
    )
  }

  const tokensFile = config?.tokensFile ?? `${srcDir}/app/tokens.css`
  const supplementalFile = `${dirname(tokensFile)}/tokens.quark-ui.css`
  const tokensContent = readTextFile(join(appDir, tokensFile))
  const baseTokens = registry.base.tokens?.content
  if (tokensContent === null) {
    add('error', `Falta ${tokensFile}.`)
  } else if (baseTokens) {
    const importState = inspectTokenImports(appDir, srcDir)
    const supplementalContent = readTextFile(join(appDir, supplementalFile))
    const available = new Set(
      collectDeclarations(tokensContent).map(([name]) => name),
    )

    if (importState.status === 'ok' && supplementalContent !== null) {
      for (const [name] of collectDeclarations(supplementalContent)) {
        available.add(name)
      }
      add('ok', `${supplementalFile} se carga después de los tokens base.`)
    } else if (supplementalContent !== null) {
      const reason =
        importState.status === 'base-only'
          ? `${supplementalFile} existe pero no se importa después de ${tokensFile}.`
          : importState.status === 'supplemental-only'
            ? `${supplementalFile} se importa sin ${tokensFile}.`
            : importState.status === 'reverse'
              ? `Los imports de tokens están en orden inverso en la entrada.`
              : importState.status === 'duplicate'
                ? (importState.message ??
                  'Los tokens se importan más de una vez en la entrada.')
                : (importState.message ??
                  `${supplementalFile} existe pero no se pudo verificar su carga.`)
      add('warning', reason)
    } else if (
      importState.status === 'duplicate' ||
      importState.status === 'reverse'
    ) {
      add(
        'warning',
        importState.message ??
          `El orden de los imports de tokens no es válido en la entrada.`,
      )
    }

    const missing = collectDeclarations(baseTokens).filter(
      ([name]) => !available.has(name),
    )
    if (missing.length > 0) {
      add(
        'error',
        `Faltan ${missing.length} variables base en ${tokensFile}.${
          supplementalContent !== null && importState.status !== 'ok'
            ? ` ${supplementalFile} no está cargado en el orden correcto.`
            : ''
        }`,
      )
    } else {
      add('ok', `${tokensFile} contiene los tokens base.`)
    }
  }

  const typographyFile = `${dirname(tokensFile)}/typography.css`
  const typographyContent = readTextFile(join(appDir, typographyFile))
  const typographyBase = registry.items.text?.files.find(
    (file) => file.path === 'src/app/typography.css',
  )?.content

  if (typographyContent !== null && typographyBase) {
    const diagnosis = diagnoseTypography(typographyBase, typographyContent)
    if (diagnosis.error) {
      add('warning', `No se pudo revisar ${typographyFile}: ${diagnosis.error}`)
    } else if (diagnosis.missing.length > 0) {
      add(
        'warning',
        `Faltan ${diagnosis.missing.length} clases o propiedades tipográficas del catálogo en ${typographyFile}: ` +
          `${diagnosis.missing.slice(0, 4).join(', ')}. Usa ` +
          '`quark-ui diff text --export <carpeta>` para fusionarlas.',
      )
    } else if (diagnosis.customized.length > 0) {
      add(
        'ok',
        `${typographyFile} está personalizado y conserva las clases del catálogo.`,
      )
    } else {
      add('ok', `${typographyFile} coincide con la tipografía del catálogo.`)
    }
  }

  let lock: UiLocalLock
  try {
    lock = readLock(appDir)
  } catch (error) {
    add('error', error instanceof Error ? error.message : String(error))
    return { checks, errors, warnings }
  }

  if (Object.keys(lock.items).length === 0) {
    add('warning', 'No hay componentes registrados en el lock.')
  }

  const sharedHashes = new Map<string, string>()
  const dependencies: Record<string, string> = {}

  for (const [name, entry] of Object.entries(lock.items).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const item = registry.items[name]
    if (!item) {
      add('warning', `${name} · ya no está en el catálogo; no se elimina.`)
    } else {
      if (entry.version !== registry.version) {
        add(
          'warning',
          `${name} · versión ${entry.version}, catálogo ${registry.version}.`,
        )
      }
      for (const [dependency, version] of Object.entries(item.dependencies)) {
        dependencies[dependency] = version
      }
      for (const required of item.requires) {
        if (!lock.items[required]) {
          add(
            'warning',
            `${name} · falta la dependencia registrada ${required}.`,
          )
        }
      }
    }

    let modified = 0
    let missing = 0

    for (const [path, hash] of Object.entries(entry.files)) {
      const previousHash = sharedHashes.get(path)
      if (previousHash !== undefined && previousHash !== hash) {
        add('error', `${path} · hashes contradictorios en el lock.`)
      } else {
        sharedHashes.set(path, hash)
      }

      const target = resolveWithin(appDir, path)
      const content = readTextFile(target)
      if (content === null) {
        missing += 1
        continue
      }
      if (sha256(content) !== hash) {
        modified += 1
      }
    }

    if (missing > 0) {
      add('error', `${name} · ${missing} archivos registrados no existen.`)
    }
    if (modified > 0) {
      add(
        'warning',
        `${name} · ${modified} archivos personalizados; se conservan.`,
      )
    }
    if (missing === 0 && modified === 0) {
      add('ok', `${name} · archivos intactos.`)
    }

    for (const [path] of Object.entries(entry.files)) {
      const content = readTextFile(resolveWithin(appDir, path))
      if (!content) continue
      for (const match of content.matchAll(
        /(?:from\s*|import\s*)(['"])(@\/[^'"]+)\1/g,
      )) {
        const specifier = match[2]
        if (
          !specifier ||
          !importCandidates(appDir, srcDir, specifier).some((candidate) =>
            existsSync(candidate),
          )
        ) {
          add('error', `${path} · import local no resuelto: ${specifier}.`)
        }
      }
    }
  }

  const missingDeps = missingDependencies(appDir, dependencies)
  const missingNames = Object.keys(missingDeps)
  if (missingNames.length > 0) {
    add(
      'warning',
      `Faltan dependencias npm: ${missingNames
        .map((name) => `${name}@${missingDeps[name]}`)
        .join(', ')}.`,
    )
  } else if (Object.keys(dependencies).length > 0) {
    add('ok', 'Dependencias npm declaradas presentes en package.json.')
  }

  return { checks, errors, warnings }
}
