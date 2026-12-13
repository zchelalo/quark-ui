import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { runDoctor } from './doctor.js'
import { sha256 } from './fs-utils.js'
import type { Registry } from './types.js'

const BASE_TOKENS = `:root {
  --color-background: #ffffff;
  --spacing-4: 1rem;
  --transition-base: 200ms ease;
}
`

const SUPPLEMENTAL = `:root {
  --spacing-4: 1rem;
  --transition-base: 200ms ease;
}
`

const TYPOGRAPHY = `.fontSizeSm {
  font-size: var(--font-size-sm);
}

.fontSizeLg {
  font-size: var(--font-size-lg);
}
`

const created: string[] = []

function makeApp(
  entry: string,
  options: { entry?: boolean; viteConfig?: string; typography?: string } = {},
): string {
  const appDir = mkdtempSync(join(tmpdir(), 'quark-ui-doctor-'))
  created.push(appDir)
  mkdirSync(join(appDir, 'src/app'), { recursive: true })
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
  writeFileSync(
    join(appDir, 'tsconfig.json'),
    `${JSON.stringify(
      { compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'] } } },
      null,
      2,
    )}\n`,
  )
  writeFileSync(
    join(appDir, 'vite.config.ts'),
    options.viteConfig ??
      "export default { resolve: { alias: { '@': '/src' } } }\n",
  )
  writeFileSync(
    join(appDir, 'src/app/tokens.css'),
    ':root {\n  --color-background: #ffffff;\n}\n',
  )
  writeFileSync(join(appDir, 'src/app/tokens.quark-ui.css'), SUPPLEMENTAL)
  writeFileSync(join(appDir, 'src/main.tsx'), entry)
  if (options.typography !== undefined) {
    writeFileSync(join(appDir, 'src/app/typography.css'), options.typography)
  }
  if (options.entry !== false) {
    writeFileSync(
      join(appDir, 'index.html'),
      '<!doctype html>\n<html><body><div id="root"></div>\n<script type="module" src="/src/main.tsx"></script>\n</body></html>\n',
    )
  }
  return appDir
}

function registry(): Registry {
  return {
    schemaVersion: 1,
    name: 'quark-ui',
    version: '0.2.1',
    items: {
      text: {
        name: 'text',
        layer: 'atoms',
        requires: [],
        dependencies: {},
        files: [
          {
            path: 'src/app/typography.css',
            content: TYPOGRAPHY,
            hash: sha256(TYPOGRAPHY),
          },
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

describe('runDoctor token imports', () => {
  it('counts the supplemental tokens when loaded after the base', () => {
    const appDir = makeApp(`import '@/app/tokens.css'
import '@/app/tokens.quark-ui.css'
`)

    const result = runDoctor(appDir, registry())

    expect(result.errors).toEqual([])
    expect(result.checks).toContainEqual({
      level: 'ok',
      message:
        'src/app/tokens.quark-ui.css se carga después de los tokens base.',
    })
  })

  it('reports reversed imports and keeps the missing variables', () => {
    const appDir = makeApp(`import '@/app/tokens.quark-ui.css'
import '@/app/tokens.css'
`)

    const result = runDoctor(appDir, registry())

    expect(result.warnings.join('\n')).toContain('orden inverso')
    expect(result.errors.join('\n')).toContain('Faltan 2 variables base')
  })

  it('reports a supplemental file that is not imported', () => {
    const appDir = makeApp("import '@/app/tokens.css'\n")

    const result = runDoctor(appDir, registry())

    expect(result.warnings.join('\n')).toContain('no se importa')
    expect(result.errors.join('\n')).toContain('Faltan 2 variables base')
  })

  it('does not warn about the entry when there is no supplemental file', () => {
    const appDir = makeApp("import '@/app/tokens.css'\n", {
      entry: false,
    })
    rmSync(join(appDir, 'src/app/tokens.quark-ui.css'))
    writeFileSync(join(appDir, 'src/app/tokens.css'), BASE_TOKENS)

    const result = runDoctor(appDir, registry())

    expect(result.errors).toEqual([])
    expect(result.warnings.join('\n')).not.toContain('entrada')
  })

  it('fails when the supplemental file exists but index.html is missing', () => {
    const appDir = makeApp("import '@/app/tokens.css'\n", {
      entry: false,
    })

    const result = runDoctor(appDir, registry())

    expect(
      result.warnings.some(
        (warning) =>
          warning.includes('no se pudo verificar') ||
          warning.includes('index.html'),
      ),
    ).toBe(true)
  })

  it('warns about missing typography classes without changing the file', () => {
    const typography = '.fontSizeSm {\n  font-size: var(--font-size-sm);\n}\n'
    const appDir = makeApp("import '@/app/tokens.css'\n", { typography })

    const result = runDoctor(appDir, registry())

    expect(result.warnings.join('\n')).toContain('typography.css')
    expect(result.warnings.join('\n')).toContain('.fontSizeLg')
    expect(readFileSync(join(appDir, 'src/app/typography.css'), 'utf8')).toBe(
      typography,
    )
  })

  it('accepts customized typography values', () => {
    const typography = `.fontSizeSm {
  font-size: 13px;
}

.fontSizeLg {
  font-size: 21px;
}
`
    const appDir = makeApp("import '@/app/tokens.css'\n", { typography })

    const result = runDoctor(appDir, registry())

    expect(result.warnings.join('\n')).not.toContain('Faltan')
    expect(result.checks).toContainEqual({
      level: 'ok',
      message:
        'src/app/typography.css está personalizado y conserva las clases del catálogo.',
    })
  })

  it('does not claim the alias is configured when a spread hides it', () => {
    const appDir = makeApp("import '@/app/tokens.css'\n", {
      viteConfig: `const aliases = {}

export default {
  plugins: [],
  resolve: { alias: { '@': '/src', ...aliases } },
}
`,
    })

    const result = runDoctor(appDir, registry())

    expect(result.warnings.join('\n')).toContain('spread')
    expect(result.checks).not.toContainEqual({
      level: 'ok',
      message: 'Alias @/ configurado en Vite.',
    })
  })
})
