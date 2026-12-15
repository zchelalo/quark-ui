import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { runCli } from './commands.js'
import { restoreManifests, snapshotManifests } from './dependencies.js'
import { sha256 } from './fs-utils.js'
import { detectPackageManager } from './init.js'
import type { Registry } from './types.js'

const BASE_TOKENS = `:root {
  --color-background: #ffffff;
  --spacing-4: 1rem;
}
`

const BUTTON_V1 = 'export function Button() { return "v1" }\n'
const BUTTON_V2 = 'export function Button() { return "v2" }\n'
const CX = 'export function cx() {}\n'

const created: string[] = []

function writeApp(): string {
  const appDir = mkdtempSync(join(tmpdir(), 'quark-ui-dist-'))
  created.push(appDir)
  mkdirSync(join(appDir, 'src/app'), { recursive: true })
  writeFileSync(
    join(appDir, 'package.json'),
    JSON.stringify({
      name: 'consumer',
      private: true,
      dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
      devDependencies: { vite: '^8.0.0', typescript: '^5.9.0' },
    }),
  )
  writeFileSync(
    join(appDir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'] } },
    }),
  )
  writeFileSync(
    join(appDir, 'vite.config.ts'),
    "export default { resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } } }\n",
  )
  writeFileSync(join(appDir, 'src/main.tsx'), "import '@/app/tokens.css'\n")
  return appDir
}

function makeRegistry(content: string, version = '0.1.0'): Registry {
  return {
    schemaVersion: 1,
    name: 'quark-ui',
    version,
    items: {
      button: {
        name: 'button',
        layer: 'atoms',
        requires: [],
        dependencies: {},
        files: [
          {
            path: 'src/components/atoms/button/index.tsx',
            content,
            hash: sha256(content),
          },
          { path: 'src/lib/cx.ts', content: CX, hash: sha256(CX) },
        ],
      },
    },
    base: {
      tokens: {
        path: 'src/app/tokens.css',
        content: BASE_TOKENS,
        hash: sha256(BASE_TOKENS),
      },
    },
  }
}

afterEach(() => {
  for (const directory of created.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('distribution commands', () => {
  it('lists, diffs and updates only intact files', () => {
    const appDir = writeApp()
    const out: string[] = []
    const err: string[] = []
    const context = {
      cwd: appDir,
      registry: makeRegistry(BUTTON_V1),
      out: (line: string) => out.push(line),
      err: (line: string) => err.push(line),
    }

    expect(runCli(['init'], context)).toBe(0)
    expect(runCli(['add', 'button'], context)).toBe(0)

    out.length = 0
    expect(runCli(['list'], context)).toBe(0)
    expect(out.join('\n')).toContain('button')
    expect(out.join('\n')).toContain('instalado')

    out.length = 0
    expect(runCli(['diff', 'button'], context)).toBe(0)
    expect(out.join('\n')).toContain('sin cambios')

    const buttonPath = join(appDir, 'src/components/atoms/button/index.tsx')
    writeFileSync(buttonPath, `${BUTTON_V1}// local\n`)

    out.length = 0
    expect(runCli(['diff', 'button'], context)).toBe(0)
    expect(out.join('\n')).toContain('cambia')

    out.length = 0
    expect(
      runCli(['update', 'button'], {
        ...context,
        registry: makeRegistry(BUTTON_V2, '0.1.1'),
      }),
    ).toBe(2)
    expect(err.join('\n')).toContain('modificado localmente')
    expect(readFileSync(buttonPath, 'utf8')).toContain('// local')

    writeFileSync(buttonPath, BUTTON_V1)
    expect(
      runCli(['update', 'button'], {
        ...context,
        registry: makeRegistry(BUTTON_V2, '0.1.1'),
      }),
    ).toBe(0)
    expect(readFileSync(buttonPath, 'utf8')).toBe(BUTTON_V2)
    expect(readFileSync(join(appDir, 'ui-local.lock.json'), 'utf8')).toContain(
      '0.1.1',
    )
  })

  it('exports a proposal without touching the installed copy', () => {
    const appDir = writeApp()
    const out: string[] = []
    const exportDir = join(appDir, 'proposal')
    const context = {
      cwd: appDir,
      registry: makeRegistry(BUTTON_V2, '0.1.1'),
      out: (line: string) => out.push(line),
      err: () => undefined,
    }

    expect(runCli(['init'], context)).toBe(0)
    expect(runCli(['add', 'button'], context)).toBe(0)
    const installed = readFileSync(
      join(appDir, 'src/components/atoms/button/index.tsx'),
      'utf8',
    )
    writeFileSync(
      join(appDir, 'src/components/atoms/button/index.tsx'),
      `${installed}// local\n`,
    )

    expect(
      runCli(['diff', 'button', '--export', exportDir], {
        ...context,
        registry: makeRegistry(BUTTON_V2, '0.1.1'),
      }),
    ).toBe(0)
    expect(
      readFileSync(
        join(exportDir, 'src/components/atoms/button/index.tsx'),
        'utf8',
      ),
    ).toBe(BUTTON_V2)
    expect(
      readFileSync(
        join(appDir, 'src/components/atoms/button/index.tsx'),
        'utf8',
      ),
    ).toContain('// local')

    expect(
      runCli(['diff', 'button', '--export', exportDir], {
        ...context,
        registry: makeRegistry(BUTTON_V2, '0.1.1'),
      }),
    ).toBe(1)
  })

  it('doctor reports intact, personalized and missing files', () => {
    const appDir = writeApp()
    const out: string[] = []
    const context = {
      cwd: appDir,
      registry: makeRegistry(BUTTON_V1),
      out: (line: string) => out.push(line),
      err: () => undefined,
    }

    expect(runCli(['init'], context)).toBe(0)
    expect(runCli(['add', 'button'], context)).toBe(0)

    out.length = 0
    expect(runCli(['doctor'], context)).toBe(0)
    expect(out.join('\n')).toContain('0 errores, 0 avisos')

    const buttonPath = join(appDir, 'src/components/atoms/button/index.tsx')
    writeFileSync(buttonPath, `${BUTTON_V1}// local\n`)
    out.length = 0
    expect(runCli(['doctor'], context)).toBe(0)
    expect(out.join('\n')).toContain('personalizados')

    rmSync(buttonPath)
    out.length = 0
    expect(runCli(['doctor'], context)).toBe(1)
    expect(out.join('\n')).toContain('no existen')
  })

  it('snapshots the workspace lockfile for rollback', () => {
    const root = mkdtempSync(join(tmpdir(), 'quark-ui-rollback-'))
    created.push(root)
    writeFileSync(join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 9\n')
    writeFileSync(
      join(root, 'package.json'),
      '{"name":"root","private":true}\n',
    )
    const appDir = join(root, 'apps/web')
    mkdirSync(appDir, { recursive: true })
    writeFileSync(
      join(appDir, 'package.json'),
      '{"name":"web","private":true}\n',
    )

    const snapshots = snapshotManifests(appDir)
    const paths = snapshots.map((entry) => entry.path)
    expect(paths).toContain(join(root, 'pnpm-lock.yaml'))
    expect(paths).toContain(join(root, 'package.json'))
    expect(paths).toContain(join(appDir, 'package.json'))
    const missingLock = snapshots.find(
      (entry) => entry.path === join(appDir, 'package-lock.json'),
    )
    expect(missingLock?.content).toBeNull()

    const createdLock = join(appDir, 'package-lock.json')
    writeFileSync(createdLock, '{"lockfileVersion":3}\n')
    restoreManifests(snapshots)
    expect(existsSync(createdLock)).toBe(false)
  })

  it('restores binary lockfiles without decoding them', () => {
    const appDir = mkdtempSync(join(tmpdir(), 'quark-ui-binary-'))
    created.push(appDir)
    const binary = Buffer.from([0xff, 0xfe, 0x00, 0x80])
    const lockPath = join(appDir, 'bun.lockb')
    writeFileSync(lockPath, binary)
    const snapshots = snapshotManifests(appDir)

    writeFileSync(lockPath, Buffer.from('changed'))
    restoreManifests(snapshots)

    expect(readFileSync(lockPath)).toEqual(binary)
  })

  it('detects the workspace manager from a nested app', () => {
    const root = mkdtempSync(join(tmpdir(), 'quark-ui-mono-'))
    created.push(root)
    writeFileSync(join(root, 'pnpm-lock.yaml'), '')
    const appDir = join(root, 'apps/web')
    mkdirSync(appDir, { recursive: true })

    expect(detectPackageManager(appDir)).toBe('pnpm')
    expect(existsSync(join(appDir, 'src'))).toBe(false)
  })
})
