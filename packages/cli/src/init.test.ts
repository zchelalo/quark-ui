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

function makeBareApp(
  options: {
    tsconfig?: unknown
    viteConfig?: string
    entry?: string
    indexHtml?: string | null
    tokens?: string
    supplemental?: string
    typography?: string
  } = {},
): string {
  const appDir = mkdtempSync(join(tmpdir(), 'quark-ui-configure-'))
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
      options.tsconfig ?? { compilerOptions: { strict: true } },
      null,
      2,
    )}\n`,
  )
  writeFileSync(
    join(appDir, 'vite.config.ts'),
    options.viteConfig ??
      `import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
})
`,
  )
  if (options.indexHtml !== null) {
    writeFileSync(
      join(appDir, 'index.html'),
      options.indexHtml ??
        '<!doctype html>\n<html><body><div id="root"></div>\n<script type="module" src="/src/main.tsx"></script>\n</body></html>\n',
    )
  }
  writeFileSync(
    join(appDir, 'src/main.tsx'),
    options.entry ??
      `import { createRoot } from 'react-dom/client'

export const entry = createRoot
`,
  )
  if (options.tokens !== undefined) {
    writeFileSync(join(appDir, 'src/app/tokens.css'), options.tokens)
  }
  if (options.supplemental !== undefined) {
    writeFileSync(
      join(appDir, 'src/app/tokens.quark-ui.css'),
      options.supplemental,
    )
  }
  if (options.typography !== undefined) {
    writeFileSync(join(appDir, 'src/app/typography.css'), options.typography)
  }
  return appDir
}

describe('initProject with --configure', () => {
  it('configures both aliases, tokens and the entry import', () => {
    const appDir = makeBareApp()

    const first = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(first.errors).toEqual([])
    expect(first.created).toEqual(
      expect.arrayContaining(['src/app/tokens.css', 'ui-local.json']),
    )
    expect(first.updated).toEqual(
      expect.arrayContaining([
        'tsconfig.json',
        'vite.config.ts',
        'src/main.tsx',
      ]),
    )

    const tsconfig = JSON.parse(
      readFileSync(join(appDir, 'tsconfig.json'), 'utf8'),
    ) as { compilerOptions: { paths: Record<string, string[]> } }
    expect(tsconfig.compilerOptions.paths['@/*']).toEqual(['./src/*'])

    const vite = readFileSync(join(appDir, 'vite.config.ts'), 'utf8')
    expect(vite).toContain("from 'node:url'")
    expect(vite).toContain("'@': fileURLToPath")
    expect(vite).toContain('plugins: [react()]')

    const entry = readFileSync(join(appDir, 'src/main.tsx'), 'utf8')
    expect(entry.startsWith("import '@/app/tokens.css'\n")).toBe(true)
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(true)

    const second = initProject(appDir, BASE_TOKENS, { configure: true })
    expect(second.errors).toEqual([])
    expect(second.created).toEqual([])
    expect(second.updated).toEqual([])
    expect(second.unchanged).toEqual(
      expect.arrayContaining([
        'tsconfig.json',
        'vite.config.ts',
        'src/main.tsx',
        'src/app/tokens.css',
        'ui-local.json',
      ]),
    )
  })

  it('does not write anything during --dry-run', () => {
    const appDir = makeBareApp()
    const originalConfig = readFileSync(join(appDir, 'tsconfig.json'), 'utf8')

    const result = initProject(appDir, BASE_TOKENS, {
      configure: true,
      dryRun: true,
    })

    expect(result.errors).toEqual([])
    expect(result.created).toContain('src/app/tokens.css')
    expect(result.updated).toContain('tsconfig.json')
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
    expect(readFileSync(join(appDir, 'tsconfig.json'), 'utf8')).toBe(
      originalConfig,
    )
  })

  it('leaves the app untouched when the alias points elsewhere', () => {
    const appDir = makeBareApp({
      tsconfig: {
        compilerOptions: {
          baseUrl: '.',
          paths: { '@/*': ['./src/lib/*'] },
        },
      },
    })
    const originalConfig = readFileSync(join(appDir, 'tsconfig.json'), 'utf8')

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors.join('\n')).toContain('apunta a')
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
    expect(readFileSync(join(appDir, 'tsconfig.json'), 'utf8')).toBe(
      originalConfig,
    )
  })

  it('leaves the app untouched when the entry cannot be resolved', () => {
    const appDir = makeBareApp({ indexHtml: null })
    const originalConfig = readFileSync(join(appDir, 'tsconfig.json'), 'utf8')

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors.join('\n')).toContain('index.html')
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(false)
    expect(readFileSync(join(appDir, 'tsconfig.json'), 'utf8')).toBe(
      originalConfig,
    )
  })

  it('edits tsconfig.app.json when the root only has references', () => {
    const appDir = makeBareApp({
      tsconfig: {
        references: [
          { path: './tsconfig.app.json' },
          { path: './tsconfig.node.json' },
        ],
      },
    })
    writeFileSync(
      join(appDir, 'tsconfig.app.json'),
      `${JSON.stringify({ compilerOptions: {}, include: ['src'] }, null, 2)}\n`,
    )
    writeFileSync(
      join(appDir, 'tsconfig.node.json'),
      `${JSON.stringify({ include: ['vite.config.ts'] }, null, 2)}\n`,
    )
    const rootConfig = readFileSync(join(appDir, 'tsconfig.json'), 'utf8')

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors).toEqual([])
    expect(readFileSync(join(appDir, 'tsconfig.json'), 'utf8')).toBe(rootConfig)
    const appConfig = JSON.parse(
      readFileSync(join(appDir, 'tsconfig.app.json'), 'utf8'),
    ) as { compilerOptions: { paths: Record<string, string[]> } }
    expect(appConfig.compilerOptions.paths['@/*']).toEqual(['./src/*'])
  })

  it('preserves foreign Vite aliases', () => {
    const appDir = makeBareApp({
      viteConfig: `import { defineConfig } from 'vite'

export default defineConfig({
  resolve: { alias: { '~': '/src' } },
})
`,
    })

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors).toEqual([])
    const vite = readFileSync(join(appDir, 'vite.config.ts'), 'utf8')
    expect(vite).toContain("'~': '/src'")
    expect(vite).toContain("'@': fileURLToPath")
  })

  it('reports the plan from the CLI before writing', () => {
    const appDir = makeBareApp()
    const out: string[] = []
    const err: string[] = []
    const context = {
      cwd: appDir,
      registry: registry(),
      out: (line: string) => out.push(line),
      err: (line: string) => err.push(line),
    }

    expect(runCli(['init', '--configure', '--dry-run'], context)).toBe(0)

    const output = out.join('\n')
    expect(output).toContain('Plan (dry run)')
    expect(output).toContain('crear       src/app/tokens.css')
    expect(output).toContain('Dry run: no se escribió ningún archivo.')
    expect(err).toEqual([])
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
  })

  it('ignores aliases that only appear in comments', () => {
    const appDir = makeBareApp({
      viteConfig: `// const previous = { '@': '/tmp' }
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [],
})
`,
    })

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors).toEqual([])
    const vite = readFileSync(join(appDir, 'vite.config.ts'), 'utf8')
    expect(vite).toContain("// const previous = { '@': '/tmp' }")
    expect(vite).toContain("'@': fileURLToPath")
  })

  it('refuses dynamic Vite configs without writing', () => {
    const appDir = makeBareApp({
      viteConfig: `import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  base: mode,
}))
`,
    })

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors.join('\n')).toContain('manualmente')
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
  })

  it('reports a Vite alias that points elsewhere', () => {
    const appDir = makeBareApp({
      viteConfig:
        "export default { resolve: { alias: { '@': '/src/lib' } } }\n",
    })

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors.join('\n')).toContain('apunta a otro destino')
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
  })

  it('refuses a spread in the exported config object', () => {
    const appDir = makeBareApp({
      viteConfig: `const base = {}

export default { ...base, resolve: { alias: { '@': '/src' } } }
`,
    })
    const originalConfig = readFileSync(join(appDir, 'vite.config.ts'), 'utf8')

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors.join('\n')).toContain('spread')
    expect(result.errors.join('\n')).toContain('resolve')
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
    expect(readFileSync(join(appDir, 'vite.config.ts'), 'utf8')).toBe(
      originalConfig,
    )
  })

  it('refuses a spread inside resolve', () => {
    const appDir = makeBareApp({
      viteConfig: `const shared = {}

export default {
  resolve: { ...shared, alias: { '@': '/src' } },
}
`,
    })

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors.join('\n')).toContain('spread')
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
  })

  it('refuses a spread inside alias even when @ looks correct', () => {
    const appDir = makeBareApp({
      viteConfig: `const aliases = {}

export default {
  resolve: { alias: { '@': '/src', ...aliases } },
}
`,
    })

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors.join('\n')).toContain('spread')
    expect(existsSync(join(appDir, 'src/app/tokens.css'))).toBe(false)
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
  })

  it('refuses computed alias keys and duplicate @ entries', () => {
    const computed = makeBareApp({
      viteConfig: `const key = '@'

export default { resolve: { alias: { [key]: '/src' } } }
`,
    })
    const computedResult = initProject(computed, BASE_TOKENS, {
      configure: true,
    })
    expect(computedResult.errors.join('\n')).toContain('clave calculada')
    expect(existsSync(join(computed, 'ui-local.json'))).toBe(false)

    const duplicate = makeBareApp({
      viteConfig:
        "export default { resolve: { alias: { '@': '/src', '@': '/other' } } }\n",
    })
    const duplicateResult = initProject(duplicate, BASE_TOKENS, {
      configure: true,
    })
    expect(duplicateResult.errors.join('\n')).toContain('más de una vez')
    expect(existsSync(join(duplicate, 'ui-local.json'))).toBe(false)
  })

  it('allows spreads outside the alias scope', () => {
    const appDir = makeBareApp({
      viteConfig: `const plugins = []

export default {
  plugins: [...plugins],
  resolve: { alias: { '~': '/src' } },
}
`,
    })

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors).toEqual([])
    const vite = readFileSync(join(appDir, 'vite.config.ts'), 'utf8')
    expect(vite).toContain('[...plugins]')
    expect(vite).toContain("'@': fileURLToPath")
  })

  it('inserts the supplemental import after the base import', () => {
    const appDir = makeBareApp({
      tokens: ':root {\n  --color-background: #ffffff;\n}\n',
      entry: "import '@/app/tokens.css'\n\nexport const entry = true\n",
    })

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors).toEqual([])
    expect(result.created).toContain('src/app/tokens.quark-ui.css')
    const entry = readFileSync(join(appDir, 'src/main.tsx'), 'utf8')
    const baseIndex = entry.indexOf("import '@/app/tokens.css'")
    const supplementalIndex = entry.indexOf(
      "import '@/app/tokens.quark-ui.css'",
    )
    expect(baseIndex).toBeGreaterThanOrEqual(0)
    expect(supplementalIndex).toBeGreaterThan(baseIndex)
  })

  it('rejects reversed token imports without writing', () => {
    const appDir = makeBareApp({
      tokens: ':root {\n  --color-background: #ffffff;\n}\n',
      supplemental:
        ':root {\n  --spacing-4: 1rem;\n  --transition-base: 200ms ease;\n}\n',
      entry: `import '@/app/tokens.quark-ui.css'
import '@/app/tokens.css'

export const entry = true
`,
    })
    const originalEntry = readFileSync(join(appDir, 'src/main.tsx'), 'utf8')

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors.join('\n')).toContain('orden inverso')
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
    expect(readFileSync(join(appDir, 'src/main.tsx'), 'utf8')).toBe(
      originalEntry,
    )
  })

  it('rejects duplicated token imports without writing', () => {
    const appDir = makeBareApp({
      tokens: BASE_TOKENS,
      entry: `import '@/app/tokens.css'
import '@/app/tokens.css'

export const entry = true
`,
    })

    const result = initProject(appDir, BASE_TOKENS, { configure: true })

    expect(result.errors.join('\n')).toContain('más de una vez')
    expect(existsSync(join(appDir, 'ui-local.json'))).toBe(false)
  })
})

describe('initProject typography diagnostics', () => {
  const canonical = `.fontSizeSm {
  font-size: var(--font-size-sm);
}

.fontSizeLg {
  font-size: var(--font-size-lg);
}
`
  const tsconfig = {
    compilerOptions: {
      baseUrl: '.',
      paths: { '@/*': ['./src/*'] },
    },
  }

  it('warns about missing classes without rewriting the file', () => {
    const existing = `.fontSizeSm {
  font-size: var(--font-size-sm);
}
`
    const appDir = makeBareApp({ tsconfig, typography: existing })

    const result = initProject(appDir, BASE_TOKENS, { typography: canonical })

    expect(result.errors).toEqual([])
    expect(result.warnings.join('\n')).toContain('typography.css')
    expect(result.warnings.join('\n')).toContain('.fontSizeLg')
    expect(readFileSync(join(appDir, 'src/app/typography.css'), 'utf8')).toBe(
      existing,
    )
  })

  it('accepts customized values and invalid CSS stays a warning', () => {
    const customized = `.fontSizeSm {
  font-size: 14px;
}

.fontSizeLg {
  font-size: 22px;
}
`
    const appDir = makeBareApp({ tsconfig, typography: customized })
    const accepted = initProject(appDir, BASE_TOKENS, {
      typography: canonical,
    })
    expect(accepted.errors).toEqual([])
    expect(accepted.warnings.join('\n')).not.toContain('no incluye')

    const invalidDir = makeBareApp({
      tsconfig,
      typography: '.fontSizeSm { /* private-token */',
    })
    const invalid = initProject(invalidDir, BASE_TOKENS, {
      typography: canonical,
    })
    expect(invalid.errors).toEqual([])
    expect(invalid.warnings.join('\n')).toContain('No se pudo revisar')
    expect(invalid.warnings.join('\n')).not.toContain('private-token')
  })
})
