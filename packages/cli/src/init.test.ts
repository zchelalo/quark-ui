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
import { sha256 } from './fs-utils.js'
import { initProject } from './init.js'
import type { Registry } from './types.js'

const BASE_TOKENS = `:root {
  --color-background: #ffffff;
  --spacing-4: 1rem;
  --transition-base: 200ms ease;
}
`

const BUTTON = 'export function Button() { return null }\n'
const CX = 'export function cx() {}\n'

const createdDirs: string[] = []

function makeApp(options: { alias?: boolean; tokens?: string } = {}): string {
  const appDir = mkdtempSync(join(tmpdir(), 'quark-ui-init-'))
  createdDirs.push(appDir)
  mkdirSync(join(appDir, 'src/app'), { recursive: true })
  writeFileSync(
    join(appDir, 'package.json'),
    `${JSON.stringify(
      {
        name: 'consumer',
        private: true,
        type: 'module',
        dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
        devDependencies: { vite: '^8.0.0', typescript: '^5.9.0' },
      },
      null,
      2,
    )}\n`,
  )
  writeFileSync(
    join(appDir, 'tsconfig.json'),
    `${JSON.stringify(
      options.alias === false
        ? { compilerOptions: { strict: true } }
        : {
            compilerOptions: {
              baseUrl: '.',
              paths: { '@/*': ['./src/*'] },
            },
          },
      null,
      2,
    )}\n`,
  )
  writeFileSync(
    join(appDir, 'vite.config.ts'),
    `import { fileURLToPath, URL } from 'node:url'
export default {
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}
`,
  )
  writeFileSync(
    join(appDir, 'src/main.tsx'),
    `import '@/app/tokens.css'\nexport const entry = true\n`,
  )

  if (options.tokens !== undefined) {
    writeFileSync(join(appDir, 'src/app/tokens.css'), options.tokens)
  }

  return appDir
}

function registry(): Registry {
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
          {
            path: 'src/components/atoms/button/index.tsx',
            content: BUTTON,
            hash: sha256(BUTTON),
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
  for (const directory of createdDirs.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe('initProject', () => {
  it('creates tokens and config, then stays idempotent', () => {
    const appDir = makeApp()

    const first = initProject(appDir, BASE_TOKENS)
    expect(first.errors).toEqual([])
    expect(first.created).toContain('src/app/tokens.css')
    expect(first.created).toContain('ui-local.json')
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(true)
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(true)

    const second = initProject(appDir, BASE_TOKENS)
    expect(second.errors).toEqual([])
    expect(second.created).toEqual([])
    expect(second.unchanged).toContain('src/app/tokens.css')
    expect(second.unchanged).toContain('ui-local.json')
  })

  it('adds a supplemental file without overwriting app tokens', () => {
    const appDir = makeApp({
      tokens: ':root {\n  --color-background: #000000;\n}\n',
    })

    const result = initProject(appDir, BASE_TOKENS)

    expect(result.errors).toEqual([])
    expect(existsSync(join(appDir, 'src/app/tokens.quark-ui.css'))).toBe(true)
    expect(readFileSync(join(appDir, 'src/app/tokens.css'), 'utf8')).toContain(
      '#000000',
    )
    expect(
      readFileSync(join(appDir, 'src/app/tokens.quark-ui.css'), 'utf8'),
    ).toContain('--spacing-4: 1rem;')
    expect(result.warnings.join('\n')).toContain('tokens.quark-ui.css')
  })

  it('fails before writing when the TypeScript alias is missing', () => {
    const appDir = makeApp({ alias: false })

    const result = initProject(appDir, BASE_TOKENS)

    expect(result.errors.join('\n')).toContain('@/')
    expect(result.created).toEqual([])
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(false)
  })
})

describe('runCli', () => {
  it('initializes and honours --dry-run', () => {
    const appDir = makeApp()
    const out: string[] = []
    const err: string[] = []
    const context = {
      cwd: appDir,
      registry: registry(),
      out: (line: string) => out.push(line),
      err: (line: string) => err.push(line),
    }

    expect(runCli(['init'], context)).toBe(0)
    expect(runCli(['add', 'button', '--dry-run'], context)).toBe(0)

    const output = out.join('\n')
    expect(output).toContain('Plan (dry run)')
    expect(output).toContain('Dry run: no se escribió ningún archivo.')
    expect(err).toEqual([])
    expect(
      existsSync(join(appDir, 'src/components/atoms/button/index.tsx')),
    ).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.lock.json'))).toBe(false)
  })

  it('installs, reports no changes, and blocks edited files with exit code 2', () => {
    const appDir = makeApp()
    const out: string[] = []
    const err: string[] = []
    const context = {
      cwd: appDir,
      registry: registry(),
      out: (line: string) => out.push(line),
      err: (line: string) => err.push(line),
    }

    expect(runCli(['init'], context)).toBe(0)
    expect(runCli(['add', 'button'], context)).toBe(0)
    expect(
      readFileSync(
        join(appDir, 'src/components/atoms/button/index.tsx'),
        'utf8',
      ),
    ).toBe(BUTTON)

    out.length = 0
    expect(runCli(['add', 'button'], context)).toBe(0)
    expect(out.join('\n')).toContain('sin cambios')

    const edited = `${BUTTON}// app change\n`
    writeFileSync(join(appDir, 'src/components/atoms/button/index.tsx'), edited)

    out.length = 0
    expect(runCli(['add', 'button'], context)).toBe(2)
    expect(err.join('\n')).toContain('modificado localmente')
    expect(
      readFileSync(
        join(appDir, 'src/components/atoms/button/index.tsx'),
        'utf8',
      ),
    ).toBe(edited)
  })
})
