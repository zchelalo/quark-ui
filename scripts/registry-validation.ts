import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import {
  allowedBareImports,
  declarationsDir,
  fail,
  forbiddenArtifactPatterns,
  type ItemDeclaration,
  rootDir,
  srcDir,
  toPosix,
} from './registry-config.js'

export function readDeclarations(): ItemDeclaration[] {
  if (!existsSync(declarationsDir)) {
    fail('no existe registry/items/.')
  }

  return readdirSync(declarationsDir)
    .filter((entry) => entry.endsWith('.json'))
    .sort()
    .map((entry) => {
      const path = join(declarationsDir, entry)
      const declaration = JSON.parse(
        readFileSync(path, 'utf8'),
      ) as ItemDeclaration

      if (!declaration.name) {
        fail(`${entry} no declara name.`)
      }

      if (!declaration.layer) {
        fail(`${declaration.name} no declara layer.`)
      }

      if (!Array.isArray(declaration.files) || declaration.files.length === 0) {
        fail(`${declaration.name} no declara archivos.`)
      }

      return declaration
    })
}

export function validateDeclarations(declarations: ItemDeclaration[]): void {
  const names = new Set<string>()

  for (const declaration of declarations) {
    if (names.has(declaration.name)) {
      fail(`nombre duplicado: ${declaration.name}.`)
    }
    names.add(declaration.name)
  }

  for (const declaration of declarations) {
    for (const required of declaration.requires ?? []) {
      if (!names.has(required)) {
        fail(
          `${declaration.name} requiere un elemento inexistente: ${required}.`,
        )
      }
    }

    if (new Set(declaration.files).size !== declaration.files.length) {
      fail(`${declaration.name} repite archivos en su lista.`)
    }

    for (const [dependency, version] of Object.entries(
      declaration.dependencies ?? {},
    )) {
      if (allowedBareImports.has(dependency)) {
        fail(
          `${declaration.name} no debe declarar ${dependency}; lo aporta la app.`,
        )
      }
      if (!/^[~^]?\d+\.\d+\.\d+/.test(version)) {
        fail(
          `${declaration.name}.dependencies.${dependency} no es una versión válida.`,
        )
      }
    }
  }

  const visiting = new Set<string>()
  const done = new Set<string>()
  const byName = new Map(declarations.map((item) => [item.name, item]))

  const visit = (name: string, trail: string[]) => {
    if (done.has(name)) {
      return
    }
    if (visiting.has(name)) {
      fail(`ciclo de dependencias: ${[...trail, name].join(' -> ')}.`)
    }

    const item = byName.get(name)
    if (!item) {
      fail(`elemento inexistente durante el recorrido: ${name}.`)
    }

    visiting.add(name)
    for (const required of item.requires ?? []) {
      visit(required, [...trail, name])
    }
    visiting.delete(name)
    done.add(name)
  }

  for (const declaration of declarations) {
    visit(declaration.name, [])
  }
}

export function resolveAliasImport(specifier: string): string[] {
  const base = join(srcDir, specifier.slice(2))
  const relativeBase = toPosix(relative(rootDir, base))

  return [
    relativeBase,
    `${relativeBase}.ts`,
    `${relativeBase}.tsx`,
    `${relativeBase}.css`,
    `${relativeBase}/index.ts`,
    `${relativeBase}/index.tsx`,
  ]
}

export function loadFileContent(path: string): string {
  if (!existsSync(path)) {
    fail(`falta el archivo ${toPosix(relative(rootDir, path))}.`)
  }

  const content = readFileSync(path, 'utf8')

  for (const rule of forbiddenArtifactPatterns) {
    if (rule.pattern.test(content)) {
      fail(
        `${toPosix(relative(rootDir, path))} contiene ${rule.label}; no debe distribuirse.`,
      )
    }
  }

  return content
}

export function collectClosure(
  declaration: ItemDeclaration,
  byName: Map<string, ItemDeclaration>,
): { files: Set<string>; dependencies: Set<string> } {
  const files = new Set<string>()
  const dependencies = new Set<string>()

  const visit = (name: string) => {
    const item = byName.get(name)
    if (!item) {
      fail(`elemento inexistente en el cierre: ${name}.`)
    }

    for (const file of item.files) {
      files.add(file)
    }

    for (const dependency of Object.keys(item.dependencies ?? {})) {
      dependencies.add(dependency)
    }

    for (const required of item.requires ?? []) {
      visit(required)
    }
  }

  visit(declaration.name)
  return { files, dependencies }
}

export function validateImports(
  declaration: ItemDeclaration,
  content: string,
  closureFiles: Set<string>,
  closureDependencies: Set<string>,
): void {
  const importPattern = /(?:from\s*|import\s*)(['"])([^'"]+)\1/g

  for (const match of content.matchAll(importPattern)) {
    const specifier = match[2]
    if (!specifier) {
      continue
    }

    if (specifier.startsWith('@/')) {
      const candidates = resolveAliasImport(specifier)
      const resolved = candidates.find((candidate) =>
        closureFiles.has(candidate),
      )

      if (!resolved) {
        fail(
          `${declaration.name} importa ${specifier}, pero ningún archivo del cierre lo satisface.`,
        )
      }

      if (!existsSync(join(rootDir, resolved))) {
        fail(
          `${declaration.name} importa ${specifier}, pero ${resolved} no existe.`,
        )
      }

      continue
    }

    if (specifier.startsWith('.')) {
      fail(
        `${declaration.name} usa un import relativo (${specifier}); usa el alias @/.`,
      )
    }

    const declaredDependency = [...closureDependencies].some(
      (dependency) =>
        specifier === dependency || specifier.startsWith(`${dependency}/`),
    )

    if (!allowedBareImports.has(specifier) && !declaredDependency) {
      fail(
        `${declaration.name} importa ${specifier}; declara esa dependencia o usa un archivo local.`,
      )
    }
  }

  const cssImportPattern = /@import\s+(?:url\()?['"]?([^'")\s]+)/g
  for (const match of content.matchAll(cssImportPattern)) {
    const specifier = match[1]
    if (!specifier) {
      continue
    }
    if (
      specifier.startsWith('http://') ||
      specifier.startsWith('https://') ||
      specifier.startsWith('//')
    ) {
      fail(`${declaration.name} importa CSS remoto (${specifier}).`)
    }
  }

  const urlPattern = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g
  for (const match of content.matchAll(urlPattern)) {
    const specifier = match[1]
    if (!specifier || specifier.startsWith('data:')) {
      continue
    }
    if (
      specifier.startsWith('http://') ||
      specifier.startsWith('https://') ||
      specifier.startsWith('//')
    ) {
      fail(`${declaration.name} referencia un recurso remoto (${specifier}).`)
    }
  }
}
