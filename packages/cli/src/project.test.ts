import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readConfig } from './project.js'

const created: string[] = []

afterEach(() => {
  for (const directory of created.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function writeConfig(srcDir: string): string {
  const appDir = mkdtempSync(join(tmpdir(), 'quark-ui-config-'))
  created.push(appDir)
  mkdirSync(join(appDir, 'src/app'), { recursive: true })
  writeFileSync(
    join(appDir, 'ui-local.json'),
    JSON.stringify({
      schemaVersion: 1,
      srcDir,
      alias: '@',
      tokensFile: 'src/app/tokens.css',
    }),
  )
  return appDir
}

describe('readConfig', () => {
  it('accepts a relative source directory within the app', () => {
    const appDir = writeConfig('src')

    expect(readConfig(appDir)).toMatchObject({ srcDir: 'src', alias: '@' })
  })

  it('rejects a source directory that escapes the app', () => {
    const appDir = writeConfig('../outside')

    expect(() => readConfig(appDir)).toThrow(/Ruta no permitida/)
  })
})
