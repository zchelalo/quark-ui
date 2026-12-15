import {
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
import { diagnoseTypography, inspectTypographyFile } from './typography.js'

const CANONICAL = `.fontSizeSm {
  font-size: var(--font-size-sm);
}

.fontSizeLg {
  font-size: var(--font-size-lg);
}
`

const created: string[] = []

afterEach(() => {
  for (const directory of created.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function makeApp(): string {
  const appDir = mkdtempSync(join(tmpdir(), 'quark-ui-typography-'))
  created.push(appDir)
  mkdirSync(join(appDir, 'src/app'), { recursive: true })
  return appDir
}

describe('diagnoseTypography', () => {
  it('reports missing classes and properties', () => {
    const result = diagnoseTypography(
      CANONICAL,
      `.fontSizeSm {
  font-size: var(--font-size-sm);
}
`,
    )

    expect(result.missing).toEqual(['.fontSizeLg · font-size'])
    expect(result.customized).toEqual([])
  })

  it('keeps custom values out of the missing list', () => {
    const result = diagnoseTypography(
      CANONICAL,
      `.fontSizeSm {
  font-size: 14px;
}

.fontSizeLg {
  font-size: var(--font-size-lg);
}
`,
    )

    expect(result.missing).toEqual([])
    expect(result.customized).toEqual(['.fontSizeSm · font-size'])
  })

  it('reports a selector that is absent', () => {
    const result = diagnoseTypography(CANONICAL, '')
    expect(result.missing).toEqual([
      '.fontSizeLg · font-size',
      '.fontSizeSm · font-size',
    ])
  })

  it('returns a parse error without exposing CSS content', () => {
    const result = diagnoseTypography(
      CANONICAL,
      '.fontSizeSm { font-size: red; /* private-token */',
    )
    expect(result.error).toBeTruthy()
    expect(result.error).not.toContain('private-token')
  })
})

describe('inspectTypographyFile', () => {
  it('returns null when the canonical CSS or existing file is absent', () => {
    const appDir = makeApp()
    expect(inspectTypographyFile(appDir, 'src', CANONICAL)).toBeNull()
    expect(inspectTypographyFile(appDir, 'src', undefined)).toBeNull()
  })

  it('accepts matching and customized typography files', () => {
    const appDir = makeApp()
    const file = join(appDir, 'src/app/typography.css')
    writeFileSync(file, CANONICAL)
    expect(inspectTypographyFile(appDir, 'src', CANONICAL)).toEqual({
      level: 'ok',
      message:
        'src/app/typography.css coincide con la tipografía del catálogo.',
    })

    const customized = CANONICAL.replace('var(--font-size-sm)', '14px')
    writeFileSync(file, customized)
    expect(inspectTypographyFile(appDir, 'src', CANONICAL)).toEqual({
      level: 'ok',
      message:
        'src/app/typography.css está personalizado y conserva las clases del catálogo.',
    })
  })

  it('warns about missing rules without rewriting the file', () => {
    const appDir = makeApp()
    const file = join(appDir, 'src/app/typography.css')
    const existing = `.fontSizeSm {
  font-size: var(--font-size-sm);
}
`
    writeFileSync(file, existing)
    const check = inspectTypographyFile(appDir, 'src', CANONICAL)
    expect(check).toMatchObject({ level: 'warning' })
    expect(check?.message).toContain('no incluye 1 clases o propiedades')
    expect(check?.message).toContain('quark-ui diff text --export')
    expect(readFileSync(file, 'utf8')).toBe(existing)
  })

  it('warns on invalid CSS and escaping symlinks', () => {
    const appDir = makeApp()
    const file = join(appDir, 'src/app/typography.css')
    writeFileSync(file, '.fontSizeSm { /* private-token */')
    const invalid = inspectTypographyFile(appDir, 'src', CANONICAL)
    expect(invalid?.level).toBe('warning')
    expect(invalid?.message).toContain('No se pudo revisar')
    expect(invalid?.message).not.toContain('private-token')

    const outside = mkdtempSync(join(tmpdir(), 'quark-ui-outside-'))
    created.push(outside)
    writeFileSync(join(outside, 'typography.css'), CANONICAL)
    rmSync(file)
    symlinkSync(join(outside, 'typography.css'), file)
    const escaped = inspectTypographyFile(appDir, 'src', CANONICAL)
    expect(escaped?.level).toBe('warning')
    expect(escaped?.message).toContain('No se pudo revisar')
  })
})
