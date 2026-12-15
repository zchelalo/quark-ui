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

const created: string[] = []

function makeApp(
  entry: string,
  options: { entry?: boolean; viteConfig?: string } = {},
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
    items: {},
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

function registryWithTypography(canonical: string): Registry {
  const base = registry()
  return {
    ...base,
    items: {
      text: {
        name: 'text',
        layer: 'atoms',
        requires: [],
        dependencies: {},
        files: [
          {
            path: 'src/app/typography.css',
            content: canonical,
            hash: sha256(canonical),
          },
        ],
      },
    },
  }
}

describe('runDoctor typography diagnostics', () => {
  const canonical = `.fontSizeSm {
  font-size: var(--font-size-sm);
}

.fontSizeLg {
  font-size: var(--font-size-lg);
}
`

  it('warns about missing classes without modifying the file', () => {
    const appDir = makeApp(`import '@/app/tokens.css'
`)
    writeFileSync(join(appDir, 'src/app/tokens.css'), BASE_TOKENS)
    const existing = `.fontSizeSm {
  font-size: var(--font-size-sm);
}
`
    writeFileSync(join(appDir, 'src/app/typography.css'), existing)

    const result = runDoctor(appDir, registryWithTypography(canonical))

    expect(result.errors).toEqual([])
    expect(result.warnings.join('\n')).toContain('typography.css')
    expect(result.warnings.join('\n')).toContain('.fontSizeLg')
    expect(
      result.checks.some(
        (check) =>
          check.level === 'warning' &&
          check.message.includes('quark-ui diff text --export'),
      ),
    ).toBe(true)
    expect(readFileSync(join(appDir, 'src/app/typography.css'), 'utf8')).toBe(
      existing,
    )
  })

  it('reports customized values as ok and warns on invalid CSS', () => {
    const appDir = makeApp(`import '@/app/tokens.css'
`)
    writeFileSync(join(appDir, 'src/app/tokens.css'), BASE_TOKENS)
    writeFileSync(
      join(appDir, 'src/app/typography.css'),
      '.fontSizeSm { font-size: 14px; }\n.fontSizeLg { font-size: 22px; }\n',
    )
    const customized = runDoctor(appDir, registryWithTypography(canonical))
    expect(customized.errors).toEqual([])
    expect(customized.warnings.join('\n')).not.toContain('no incluye')
    expect(customized.checks).toContainEqual({
      level: 'ok',
      message:
        'src/app/typography.css está personalizado y conserva las clases del catálogo.',
    })

    writeFileSync(
      join(appDir, 'src/app/typography.css'),
      '.fontSizeSm { /* private-token */',
    )
    const invalid = runDoctor(appDir, registryWithTypography(canonical))
    expect(invalid.errors).toEqual([])
    expect(invalid.warnings.join('\n')).toContain('No se pudo revisar')
    expect(invalid.warnings.join('\n')).not.toContain('private-token')
  })
})
