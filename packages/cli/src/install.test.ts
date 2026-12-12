import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { sha256 } from './fs-utils.js'
import { installItems, planInstall } from './install.js'
import { parseRegistry } from './registry.js'
import type { Registry } from './types.js'

const CX = 'export function cx() {}\n'
const BUTTON = 'export function Button() { return null }\n'
const CARD = 'export function Card() { return null }\n'
const BOX = 'export function Box() { return null }\n'
const FLEX_BOX = 'export function FlexBox() { return null }\n'
const CONTROL_SURFACE = 'export function controlSurface() {}\n'

const createdDirs: string[] = []

function registry(): Registry {
  const file = (path: string, content: string) => ({
    path,
    content,
    hash: sha256(content),
  })

  return {
    schemaVersion: 1,
    name: 'quark-ui',
    version: '0.1.0',
    items: {
      button: {
        name: 'button',
        layer: 'atoms',
        requires: [],
        dependencies: {},
        files: [
          file('src/components/atoms/button/index.tsx', BUTTON),
          file('src/lib/cx.ts', CX),
        ],
      },
      'control-surface': {
        name: 'control-surface',
        layer: 'atoms',
        requires: [],
        dependencies: {},
        files: [
          file(
            'src/components/atoms/control-surface/control-surface.ts',
            CONTROL_SURFACE,
          ),
        ],
      },
      box: {
        name: 'box',
        layer: 'atoms',
        requires: ['control-surface'],
        dependencies: {},
        files: [
          file('src/components/atoms/box/index.tsx', BOX),
          file('src/lib/cx.ts', CX),
        ],
      },
      'flex-box': {
        name: 'flex-box',
        layer: 'atoms',
        requires: ['box'],
        dependencies: {},
        files: [
          file('src/components/atoms/flex-box/index.tsx', FLEX_BOX),
          file('src/lib/cx.ts', CX),
        ],
      },
      card: {
        name: 'card',
        layer: 'molecules',
        requires: ['flex-box', 'control-surface'],
        dependencies: {},
        files: [
          file('src/components/molecules/card/index.tsx', CARD),
          file('src/lib/cx.ts', CX),
        ],
      },
    },
    base: {},
  }
}

function makeApp(): string {
  const appDir = mkdtempSync(join(tmpdir(), 'quark-ui-install-'))
  createdDirs.push(appDir)
  mkdirSync(join(appDir, 'src/app'), { recursive: true })
  writeFileSync(
    join(appDir, 'package.json'),
    `${JSON.stringify({ name: 'consumer', private: true }, null, 2)}\n`,
  )
  writeFileSync(
    join(appDir, 'ui-local.json'),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        srcDir: 'src',
        alias: '@',
        tokensFile: 'src/app/tokens.css',
      },
      null,
      2,
    )}\n`,
  )
  return appDir
}

afterEach(() => {
  for (const directory of createdDirs.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('planInstall', () => {
  it('installs only the requested item and its closure', () => {
    const appDir = makeApp()
    const plan = planInstall(appDir, registry(), ['button'])
    const install = installItems(appDir, registry(), ['button'])

    expect(plan.items).toEqual(['button'])
    expect(install.summary?.created.sort()).toEqual(
      ['src/components/atoms/button/index.tsx', 'src/lib/cx.ts'].sort(),
    )
    expect(existsSync(join(appDir, 'src/components/atoms/box'))).toBe(false)
    expect(existsSync(join(appDir, 'src/components/molecules/card'))).toBe(
      false,
    )
  })

  it('resolves card dependencies and deduplicates shared files', () => {
    const appDir = makeApp()
    const plan = planInstall(appDir, registry(), ['card', 'button'])

    expect(plan.items).toEqual([
      'control-surface',
      'box',
      'flex-box',
      'card',
      'button',
    ])

    const cxFiles = plan.files.filter((file) => file.path === 'src/lib/cx.ts')
    expect(cxFiles).toHaveLength(1)
    expect(cxFiles[0]?.items.sort()).toEqual([
      'box',
      'button',
      'card',
      'flex-box',
    ])

    installItems(appDir, registry(), ['card', 'button'])
    expect(readFileSync(join(appDir, 'src/lib/cx.ts'), 'utf8')).toBe(CX)
  })

  it('produces an empty second diff and does not rewrite the lock', () => {
    const appDir = makeApp()
    installItems(appDir, registry(), ['card', 'button'])
    const lockBefore = readFileSync(join(appDir, 'ui-local.lock.json'), 'utf8')

    const plan = planInstall(appDir, registry(), ['card', 'button'])
    expect(plan.files.every((file) => file.status === 'unchanged')).toBe(true)

    const second = installItems(appDir, registry(), ['card', 'button'])
    expect(second.summary?.created).toEqual([])
    expect(second.summary?.updated).toEqual([])
    expect(readFileSync(join(appDir, 'ui-local.lock.json'), 'utf8')).toBe(
      lockBefore,
    )
  })

  it('preserves a locally edited button and blocks its own reinstall', () => {
    const appDir = makeApp()
    installItems(appDir, registry(), ['card', 'button'])

    const buttonPath = join(appDir, 'src/components/atoms/button/index.tsx')
    const custom = `${BUTTON}// local change\n`
    writeFileSync(buttonPath, custom)

    const cardOnly = installItems(appDir, registry(), ['card'])
    expect(cardOnly.conflicts).toEqual([])
    expect(readFileSync(buttonPath, 'utf8')).toBe(custom)

    const reinstalled = installItems(appDir, registry(), ['button'])
    expect(reinstalled.conflicts).toEqual([
      {
        path: 'src/components/atoms/button/index.tsx',
        reason: 'modified',
        items: ['button'],
      },
    ])
    expect(reinstalled.summary).toBeNull()
    expect(readFileSync(buttonPath, 'utf8')).toBe(custom)
  })

  it('blocks the whole installation when a shared dependency is foreign', () => {
    const appDir = makeApp()
    mkdirSync(join(appDir, 'src/components/atoms/box'), { recursive: true })
    writeFileSync(
      join(appDir, 'src/components/atoms/box/index.tsx'),
      'export const Box = "foreign"\n',
    )

    const result = installItems(appDir, registry(), ['card', 'button'])

    expect(result.conflicts).toEqual([
      {
        path: 'src/components/atoms/box/index.tsx',
        reason: 'foreign',
        items: ['box'],
      },
    ])
    expect(existsSync(join(appDir, 'src/components/molecules/card'))).toBe(
      false,
    )
    expect(existsSync(join(appDir, 'src/components/atoms/button'))).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.lock.json'))).toBe(false)
  })

  it('keeps shared file hashes consistent when updating one owner', () => {
    const appDir = makeApp()
    installItems(appDir, registry(), ['card', 'button'])

    const next = registry()
    next.version = '0.1.1'
    const newCx = 'export function cx() { /* v2 */ }\n'
    const button = next.items.button
    if (!button) {
      throw new Error('missing fixture')
    }
    button.files = [
      {
        path: 'src/components/atoms/button/index.tsx',
        content: BUTTON,
        hash: sha256(BUTTON),
      },
      { path: 'src/lib/cx.ts', content: newCx, hash: sha256(newCx) },
    ]

    const result = installItems(appDir, next, ['button'])
    expect(result.conflicts).toEqual([])

    const lock = JSON.parse(
      readFileSync(join(appDir, 'ui-local.lock.json'), 'utf8'),
    ) as {
      items: Record<string, { version: string; files: Record<string, string> }>
    }
    expect(lock.items.button?.files['src/lib/cx.ts']).toBe(sha256(newCx))
    expect(lock.items.card?.files['src/lib/cx.ts']).toBe(sha256(newCx))
    expect(lock.items.card?.version).toBe('0.1.0')
  })

  it('never writes during planning (dry run)', () => {
    const appDir = makeApp()
    planInstall(appDir, registry(), ['card', 'button'])

    expect(existsSync(join(appDir, 'src/components'))).toBe(false)
    expect(existsSync(join(appDir, 'src/lib'))).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.lock.json'))).toBe(false)
  })

  it('rejects tampered registry paths and symlink escapes', () => {
    const unsafe = registry()
    const target = unsafe.items.button
    if (!target) {
      throw new Error('missing fixture')
    }
    target.files = [{ path: '../escape.ts', content: 'x', hash: sha256('x') }]

    expect(() => parseRegistry({ ...unsafe, schemaVersion: 1 })).toThrow(
      'Ruta no permitida',
    )

    const appDir = makeApp()
    const outside = mkdtempSync(join(tmpdir(), 'quark-ui-outside-'))
    createdDirs.push(outside)
    symlinkSync(outside, join(appDir, 'src/components'))

    expect(() => planInstall(appDir, registry(), ['button'])).toThrow(
      'enlace simbólico',
    )
    expect(existsSync(join(outside, 'atoms'))).toBe(false)
  })
})

describe('registry parsing', () => {
  it('rejects hashes that do not match their content', () => {
    const tampered = registry()
    const button = tampered.items.button
    if (!button) {
      throw new Error('missing fixture')
    }
    button.files = [
      {
        path: 'src/components/atoms/button/index.tsx',
        content: 'changed',
        hash: sha256('original'),
      },
    ]

    expect(() => parseRegistry(tampered)).toThrow('hash')
  })
})
