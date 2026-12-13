import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const workRoot = resolve('/tmp/opencode')
mkdirSync(workRoot, { recursive: true })
const stagingDir = mkdtempSync(join(workRoot, 'quark-ui-install-'))
const fixtureDir = join(rootDir, 'fixtures/vite')
const steps: { command: string; result: string }[] = []

function sha256(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex')
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message)
  }
}

function run(
  command: string,
  args: string[],
  options: { cwd?: string; allowFailure?: boolean } = {},
): { status: number; output: string } {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? stagingDir,
    encoding: 'utf8',
    env: { ...process.env, CI: '1' },
  })
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim()
  steps.push({
    command: [command, ...args].join(' '),
    result: output.split('\n').slice(-12).join('\n'),
  })

  if (!options.allowFailure && result.status !== 0) {
    throw new Error(
      `Falló (${result.status}): ${command} ${args.join(' ')}\n${output}`,
    )
  }

  return { status: result.status ?? 1, output }
}

function copyFixture(destination: string): void {
  cpSync(fixtureDir, destination, {
    recursive: true,
    filter: (source) => {
      const name = source.split('/').pop() ?? ''
      return !['node_modules', 'dist', 'package-lock.json'].includes(name)
    },
  })
}

function prepareUnconfiguredFixture(destination: string): void {
  copyFixture(destination)

  const tsconfigPath = join(destination, 'tsconfig.json')
  const tsconfig = JSON.parse(readFileSync(tsconfigPath, 'utf8')) as {
    compilerOptions?: Record<string, unknown>
  }
  if (tsconfig.compilerOptions) {
    delete tsconfig.compilerOptions.paths
  }
  writeFileSync(tsconfigPath, `${JSON.stringify(tsconfig, null, 2)}\n`)

  writeFileSync(
    join(destination, 'vite.config.ts'),
    `import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
})
`,
  )

  const mainPath = join(destination, 'src/main.tsx')
  writeFileSync(
    mainPath,
    readFileSync(mainPath, 'utf8').replace("import '@/app/tokens.css'\n", ''),
  )

  writeFileSync(
    join(destination, 'src/app/tokens.css'),
    `:root {
  --color-background: #ffffff;
}
`,
  )

  writeFileSync(
    join(destination, 'src/App.tsx'),
    `import { Button } from '@/components/atoms/button'

export function App() {
  return <Button>Hola</Button>
}
`,
  )
}

function listFiles(directory: string, prefix = ''): string[] {
  const output: string[] = []

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (
      [
        'node_modules',
        'dist',
        '.git',
        'playwright-report',
        'test-results',
      ].includes(entry.name)
    ) {
      continue
    }

    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name
    const absolutePath = join(directory, entry.name)

    if (entry.isDirectory()) {
      output.push(...listFiles(absolutePath, relativePath))
    } else if (entry.isFile()) {
      output.push(relativePath)
    }
  }

  return output.sort()
}

function snapshot(directory: string): Record<string, string> {
  const files: Record<string, string> = {}
  for (const file of listFiles(directory)) {
    files[file] = sha256(readFileSync(join(directory, file)))
  }
  return files
}

async function waitForServer(url: string): Promise<void> {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.ok) {
        return
      }
    } catch {
      // Server still starting.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 250))
  }
  throw new Error(`El servidor ${url} no respondió a tiempo.`)
}

async function main(): Promise<void> {
  const tarballDir = join(stagingDir, 'tarball')
  mkdirSync(tarballDir)
  run('npm', [
    'pack',
    join(rootDir, 'packages/cli'),
    '--pack-destination',
    tarballDir,
  ])

  const tarballName = readdirSync(tarballDir).find((entry) =>
    entry.endsWith('.tgz'),
  )
  assert(tarballName, 'npm pack no produjo un tarball.')
  const tarball = join(tarballDir, tarballName)

  const archive = run('tar', ['-tzf', tarball])
  const entries = archive.output.split('\n')
  assert(
    entries.includes('package/dist/cli.js'),
    'Falta el binario en el tarball.',
  )
  assert(
    entries.includes('package/dist/registry/index.json'),
    'Falta el registro en el tarball.',
  )
  assert(
    !entries.some((entry) =>
      /^package\/(src|docs|e2e|registry|scripts|fixtures)\//.test(entry),
    ),
    'El tarball incluye archivos internos.',
  )

  const toolsDir = join(stagingDir, 'tools')
  mkdirSync(toolsDir)
  writeFileSync(
    join(toolsDir, 'package.json'),
    `${JSON.stringify({ name: 'consumer-tools', private: true }, null, 2)}\n`,
  )
  run(
    'npm',
    ['install', '--no-audit', '--no-fund', '--loglevel=error', tarball],
    { cwd: toolsDir },
  )
  const cli = join(toolsDir, 'node_modules/.bin/quark-ui')
  assert(existsSync(cli), 'El bin quark-ui no quedó instalado.')
  const version = run(cli, ['--version'])
  const cliPackage = JSON.parse(
    readFileSync(join(rootDir, 'packages/cli/package.json'), 'utf8'),
  ) as { name: string; version: string }
  assert(
    version.output.includes(`${cliPackage.name} ${cliPackage.version}`),
    `Versión inesperada: ${version.output}`,
  )

  const appDir = join(stagingDir, 'consumer')
  copyFixture(appDir)
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {
    cwd: appDir,
  })

  const packageBefore = readFileSync(join(appDir, 'package.json'), 'utf8')
  const fullInstall = [
    'card',
    'button',
    'text',
    'title',
    'label',
    'link',
    'field',
    'input-text',
    'input-password',
    'text-area',
    'checkbox',
    'badge',
    'skeleton',
    'spinner',
    'separator',
    'icon-button',
    'select',
    'tooltip',
    'dialog',
    'accordion',
    'paginator',
    'data-table',
    'theme-clinical',
    'theme-editorial',
  ]

  run(cli, ['init', '--cwd', appDir])
  assert(
    existsSync(join(appDir, 'src/app/tokens.css')),
    'init no escribió tokens.css.',
  )
  assert(
    existsSync(join(appDir, 'ui-local.json')),
    'init no escribió ui-local.json.',
  )

  const dryRunBefore = snapshot(appDir)
  const dryRun = run(cli, ['add', ...fullInstall, '--dry-run', '--cwd', appDir])
  assert(
    dryRun.output.includes('Plan (dry run)'),
    'Falta el encabezado dry run.',
  )
  assert(
    dryRun.output.includes('Dry run: no se escribió ningún archivo.'),
    'Falta el aviso de dry run.',
  )
  assert(
    dryRun.output.includes('@floating-ui/dom'),
    '--dry-run no muestra la dependencia de posicionamiento.',
  )
  assert(
    dryRun.output.includes('@tanstack/react-table'),
    '--dry-run no muestra la dependencia de la tabla.',
  )
  const dryRunAfter = snapshot(appDir)
  assert(
    JSON.stringify(dryRunBefore) === JSON.stringify(dryRunAfter),
    '--dry-run modificó archivos.',
  )
  assert(
    !existsSync(join(appDir, 'ui-local.lock.json')),
    '--dry-run escribió el lock.',
  )

  const firstAdd = run(cli, ['add', ...fullInstall, '--cwd', appDir])
  assert(
    firstAdd.output.includes('Dependencias instaladas'),
    'El CLI no instaló las dependencias declaradas.',
  )
  for (const file of [
    'src/components/atoms/button/index.tsx',
    'src/components/atoms/box/index.tsx',
    'src/components/atoms/flex-box/index.tsx',
    'src/components/atoms/control-surface/control-surface.ts',
    'src/components/atoms/text/index.tsx',
    'src/components/atoms/input-text/index.tsx',
    'src/components/atoms/input-password/index.tsx',
    'src/components/atoms/checkbox/index.tsx',
    'src/components/molecules/field/index.tsx',
    'src/components/molecules/card/index.tsx',
    'src/components/molecules/card/card.module.css',
    'src/app/typography.css',
    'src/app/themes/clinical.css',
    'src/app/themes/editorial.css',
  ]) {
    assert(existsSync(join(appDir, file)), `Falta ${file}.`)
  }
  assert(
    readFileSync(join(appDir, 'ui-local.lock.json'), 'utf8').includes(
      '"button"',
    ),
    'El lock no registra button.',
  )

  const installedSource = listFiles(join(appDir, 'src'))
    .filter((file) => /\.(ts|tsx|css)$/.test(file))
    .map((file) => readFileSync(join(appDir, 'src', file), 'utf8'))
    .join('\n')
  assert(
    !installedSource.includes("from 'quark-ui'") &&
      !installedSource.includes('from "quark-ui"'),
    'La app importa componentes desde el paquete quark-ui.',
  )
  assert(
    installedSource.includes("from '@/components/atoms/button'"),
    'La app no importa Button desde su propio alias.',
  )

  for (const dependency of ['clsx', 'react-hook-form']) {
    assert(
      !existsSync(join(appDir, 'node_modules', dependency)),
      `Se instaló una dependencia innecesaria: ${dependency}.`,
    )
  }
  assert(
    !packageBefore.includes('@floating-ui') &&
      !packageBefore.includes('@tanstack'),
    'El consumidor ya traía las dependencias antes de ejecutar el CLI.',
  )
  const packageAfter = JSON.parse(
    readFileSync(join(appDir, 'package.json'), 'utf8'),
  ) as {
    dependencies?: Record<string, string>
    devDependencies?: Record<string, string>
  }
  const appDependencies = {
    ...packageAfter.devDependencies,
    ...packageAfter.dependencies,
  }
  assert(
    appDependencies['@floating-ui/dom'] !== undefined &&
      appDependencies['@tanstack/react-table'] !== undefined,
    'El CLI no registró las dependencias en package.json.',
  )
  assert(
    appDependencies.clsx === undefined &&
      appDependencies['react-hook-form'] === undefined,
    'El CLI añadió dependencias innecesarias.',
  )
  assert(
    !existsSync(join(appDir, 'node_modules/quark-ui')),
    'quark-ui quedó como dependencia de la aplicación.',
  )
  assert(
    existsSync(join(appDir, 'node_modules/@floating-ui/dom')) &&
      existsSync(join(appDir, 'node_modules/@tanstack/react-table')),
    'Faltan dependencias instaladas automáticamente.',
  )

  const list = run(cli, ['list', '--cwd', appDir])
  assert(
    list.output.includes('button') && list.output.includes('instalado'),
    'list no muestra el estado instalado.',
  )
  const diff = run(cli, ['diff', 'button', '--cwd', appDir])
  assert(
    diff.output.includes('sin cambios'),
    'diff no detecta una instalación intacta.',
  )
  const doctor = run(cli, ['doctor', '--cwd', appDir])
  assert(
    doctor.status === 0 && doctor.output.includes('0 errores'),
    `doctor falló en el consumidor:\n${doctor.output}`,
  )

  const firstInstall = snapshot(appDir)
  const second = run(cli, ['add', ...fullInstall, '--cwd', appDir])
  assert(
    second.output.includes('sin cambios'),
    'La reinstalación no informó cambios vacíos.',
  )
  assert(
    JSON.stringify(firstInstall) === JSON.stringify(snapshot(appDir)),
    'La segunda instalación modificó archivos.',
  )

  run('npm', ['run', 'build'], { cwd: appDir })
  assert(
    existsSync(join(appDir, 'dist/index.html')),
    'El build no produjo dist.',
  )

  const preview = spawn(
    'npm',
    ['run', 'preview', '--', '--port', '5199', '--strictPort'],
    { cwd: appDir, stdio: 'ignore', detached: true },
  )

  try {
    await waitForServer('http://127.0.0.1:5199')
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      })
      await page.goto('http://127.0.0.1:5199')
      await page
        .getByRole('heading', { name: 'Componentes locales, app propia' })
        .waitFor()

      const lightTheme = await page.locator('html').getAttribute('data-theme')
      assert(
        lightTheme === null || lightTheme === 'light',
        'Tema inicial inesperado.',
      )
      const lightBackground = await page.evaluate(
        () => getComputedStyle(document.documentElement).backgroundColor,
      )

      await page.getByRole('button', { name: 'Cambiar tema' }).click()
      await page.locator('html[data-theme="dark"]').waitFor()
      await page.waitForTimeout(300)
      const darkBackground = await page.evaluate(
        () => getComputedStyle(document.documentElement).backgroundColor,
      )
      assert(
        darkBackground !== lightBackground,
        'El tema oscuro no cambió el fondo.',
      )

      const externalTable = page.getByRole('table', { name: 'Equipo' })
      assert(
        (await externalTable.getByRole('row').count()) === 3,
        'La tabla externa no renderizó sus filas.',
      )

      const project = page.getByRole('combobox', { name: 'Proyecto' })
      await project.click()
      await page.getByRole('searchbox', { name: 'Buscar opciones' }).fill('bra')
      await page.getByRole('option', { name: 'Bravo' }).click()
      assert(
        (await project.textContent())?.includes('Bravo'),
        'El Select externo no cambió de valor.',
      )

      const input = page.getByLabel('Nombre')
      await input.fill('Ada Lovelace')
      const password = page.getByRole('textbox', { name: /Contraseña/ })
      await password.fill('secreto123')
      await page.getByRole('button', { name: 'Mostrar contraseña' }).click()
      assert(
        (await password.getAttribute('type')) === 'text',
        'La contraseña no cambió a texto.',
      )
      assert(
        (await password.inputValue()) === 'secreto123',
        'La contraseña perdió su valor al alternar la visibilidad.',
      )
      await page.getByRole('checkbox', { name: /Acepto/ }).check()
      await page.getByRole('button', { name: 'Guardar cambios' }).click()
      await page
        .getByRole('status')
        .filter({ hasText: 'Guardado para Ada Lovelace.' })
        .waitFor()

      const screenshotPath = join(stagingDir, 'consumer-desktop.png')
      await page.screenshot({ path: screenshotPath, fullPage: true })

      await page.setViewportSize({ width: 360, height: 800 })
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      assert(overflow <= 1, `Desbordamiento horizontal: ${overflow}px.`)
      steps.push({
        command: 'playwright consumer',
        result: `tema ${lightTheme ?? 'light'} → dark, formulario OK, captura ${screenshotPath}`,
      })
    } finally {
      await browser.close()
    }
  } finally {
    if (preview.pid) {
      try {
        process.kill(-preview.pid, 'SIGTERM')
      } catch {
        preview.kill('SIGTERM')
      }
    }
  }

  const buttonPath = join(appDir, 'src/components/atoms/button/index.tsx')
  const buttonBefore = readFileSync(buttonPath, 'utf8')
  const customized = `${buttonBefore}\n// Ajuste local del consumidor.\n`
  writeFileSync(buttonPath, customized)
  const customizedHash = sha256(readFileSync(buttonPath))

  run(cli, ['add', 'card', '--cwd', appDir])
  assert(
    sha256(readFileSync(buttonPath)) === customizedHash,
    'Añadir Card sobrescribió el Button personalizado.',
  )

  const reinstall = run(cli, ['add', 'button', '--cwd', appDir], {
    allowFailure: true,
  })
  assert(
    reinstall.status === 2,
    'Reinstalar Button no bloqueó el archivo editado.',
  )
  assert(
    reinstall.output.includes('modificado localmente'),
    'El conflicto no explica la modificación local.',
  )
  assert(
    sha256(readFileSync(buttonPath)) === customizedHash,
    'El Button personalizado cambió tras el conflicto.',
  )

  const configureDir = join(stagingDir, 'configure')
  prepareUnconfiguredFixture(configureDir)
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {
    cwd: configureDir,
  })

  const configureBefore = snapshot(configureDir)
  const configureDry = run(cli, [
    'init',
    '--configure',
    '--dry-run',
    '--cwd',
    configureDir,
  ])
  assert(
    configureDry.output.includes('Plan (dry run)') &&
      configureDry.output.includes('Dry run: no se escribió ningún archivo.'),
    'init --configure --dry-run no mostró el plan.',
  )
  assert(
    JSON.stringify(configureBefore) === JSON.stringify(snapshot(configureDir)),
    'init --configure --dry-run modificó archivos.',
  )

  const configure = run(cli, ['init', '--configure', '--cwd', configureDir])
  assert(
    configure.output.includes('actualizar  tsconfig.json'),
    'init --configure no actualizó TypeScript.',
  )
  assert(
    readFileSync(join(configureDir, 'tsconfig.json'), 'utf8').includes('"@/*"'),
    'init --configure no añadió el alias al tsconfig.',
  )
  assert(
    readFileSync(join(configureDir, 'vite.config.ts'), 'utf8').includes(
      "fileURLToPath(new URL('./src', import.meta.url))",
    ),
    'init --configure no añadió el alias a Vite.',
  )
  assert(
    existsSync(join(configureDir, 'src/app/tokens.quark-ui.css')),
    'init --configure no generó los tokens suplementarios.',
  )
  const configureEntry = readFileSync(
    join(configureDir, 'src/main.tsx'),
    'utf8',
  )
  assert(
    configureEntry.startsWith(
      "import '@/app/tokens.css'\nimport '@/app/tokens.quark-ui.css'\n",
    ),
    'init --configure no importó los tokens en el orden correcto.',
  )

  const configureAgain = run(cli, [
    'init',
    '--configure',
    '--cwd',
    configureDir,
  ])
  assert(
    configureAgain.output.includes('sin cambios tsconfig.json') &&
      configureAgain.output.includes('sin cambios vite.config.ts'),
    'init --configure no es idempotente.',
  )

  run(cli, ['add', 'button', '--cwd', configureDir])
  const configureDoctor = run(cli, ['doctor', '--cwd', configureDir])
  assert(
    configureDoctor.status === 0 &&
      configureDoctor.output.includes('0 errores'),
    `doctor falló tras init --configure:\n${configureDoctor.output}`,
  )
  run('npm', ['run', 'build'], { cwd: configureDir })
  assert(
    existsSync(join(configureDir, 'dist/index.html')),
    'La app configurada por el CLI no compiló.',
  )
  steps.push({
    command: 'init --configure en app Vite sin preparar',
    result: 'alias, tokens, import, add y build verificados',
  })

  const collisionDir = join(stagingDir, 'collision')
  copyFixture(collisionDir)
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {
    cwd: collisionDir,
  })
  run(cli, ['init', '--cwd', collisionDir])
  run(cli, ['add', 'button', '--cwd', collisionDir])

  const foreignBox = 'export const Box = "foreign"\n'
  mkdirSync(join(collisionDir, 'src/components/atoms/box'), { recursive: true })
  writeFileSync(
    join(collisionDir, 'src/components/atoms/box/index.tsx'),
    foreignBox,
  )
  const lockBefore = readFileSync(
    join(collisionDir, 'ui-local.lock.json'),
    'utf8',
  )
  const collision = run(cli, ['add', 'card', '--cwd', collisionDir], {
    allowFailure: true,
  })
  assert(collision.status === 2, 'La colisión no bloqueó la instalación.')
  assert(
    collision.output.includes('archivo ajeno al registro'),
    'El conflicto no identifica el archivo ajeno.',
  )
  assert(
    readFileSync(
      join(collisionDir, 'src/components/atoms/box/index.tsx'),
      'utf8',
    ) === foreignBox,
    'La colisión sobrescribió el archivo ajeno.',
  )
  assert(
    !existsSync(join(collisionDir, 'src/components/molecules/card')),
    'La colisión dejó Card a medio instalar.',
  )
  assert(
    !existsSync(join(collisionDir, 'src/components/atoms/flex-box')),
    'La colisión dejó dependencias a medio instalar.',
  )
  assert(
    readFileSync(join(collisionDir, 'ui-local.lock.json'), 'utf8') ===
      lockBefore,
    'La colisión modificó el lock.',
  )

  run(cli, ['add', 'theme-editorial', '--cwd', collisionDir])
  assert(
    existsSync(join(collisionDir, 'src/app/themes/editorial.css')),
    'El tema editorial no se instaló por separado.',
  )
  assert(
    !existsSync(join(collisionDir, 'src/app/themes/clinical.css')),
    'Instalar un tema copió el otro.',
  )

  const textAppDir = join(stagingDir, 'text-only')
  copyFixture(textAppDir)
  run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {
    cwd: textAppDir,
  })
  run(cli, ['init', '--cwd', textAppDir])
  run(cli, ['add', 'text', '--cwd', textAppDir])
  assert(
    existsSync(join(textAppDir, 'src/components/atoms/text/index.tsx')),
    'Text no se instaló.',
  )
  assert(
    existsSync(join(textAppDir, 'src/app/typography.css')),
    'La tipografía compartida no se instaló con Text.',
  )
  assert(
    !existsSync(join(textAppDir, 'src/components/atoms/button')),
    'Instalar Text copió componentes no solicitados.',
  )
  writeFileSync(
    join(textAppDir, 'src/App.tsx'),
    `import { Text } from '@/components/atoms/text'

export function App() {
  return (
    <main className="layout">
      <Text typographySize="large" typographyWeight="bold">
        Texto instalado por separado.
      </Text>
    </main>
  )
}
`,
  )
  run('npm', ['run', 'build'], { cwd: textAppDir })
  assert(
    existsSync(join(textAppDir, 'dist/index.html')),
    'Instalar solo Text no compila.',
  )

  const monorepoDir = join(stagingDir, 'monorepo')
  const monorepoApp = join(monorepoDir, 'apps/web')
  mkdirSync(join(monorepoDir, 'apps'), { recursive: true })
  copyFixture(monorepoApp)
  writeFileSync(
    join(monorepoDir, 'package.json'),
    `${JSON.stringify(
      {
        name: 'quark-ui-monorepo',
        private: true,
        packageManager: 'pnpm@10.15.0',
        pnpm: { onlyBuiltDependencies: ['esbuild'] },
      },
      null,
      2,
    )}\n`,
  )
  writeFileSync(
    join(monorepoDir, 'pnpm-workspace.yaml'),
    'packages:\n  - apps/*\n',
  )
  run('pnpm', ['install', '--reporter=silent'], { cwd: monorepoDir })
  run(cli, ['init', '--cwd', monorepoApp])
  const monorepoAdd = run(cli, ['add', 'select', '--cwd', monorepoApp])
  assert(
    monorepoAdd.output.includes('Dependencias instaladas'),
    'El CLI no instaló dependencias con pnpm en el monorepo.',
  )
  const monorepoPackage = JSON.parse(
    readFileSync(join(monorepoApp, 'package.json'), 'utf8'),
  ) as { dependencies?: Record<string, string> }
  assert(
    monorepoPackage.dependencies?.['@floating-ui/dom'] !== undefined,
    'La dependencia no quedó en apps/web.',
  )
  const rootPackage = readFileSync(join(monorepoDir, 'package.json'), 'utf8')
  assert(
    !rootPackage.includes('@floating-ui') && !rootPackage.includes('@tanstack'),
    'La dependencia quedó en el manifiesto raíz.',
  )
  assert(
    existsSync(join(monorepoApp, 'src/components/molecules/select/index.tsx')),
    'Select no se escribió en apps/web.',
  )
  assert(
    !existsSync(join(monorepoDir, 'src/components')),
    'El CLI escribió componentes en la raíz del monorepo.',
  )
  writeFileSync(
    join(monorepoApp, 'src/App.tsx'),
    `import { Select } from '@/components/molecules/select'

export function App() {
  return (
    <main className="layout">
      <Select
        aria-label="Proyecto"
        defaultValue="atlas"
        options={[
          { value: 'atlas', label: 'Atlas' },
          { value: 'bravo', label: 'Bravo' },
        ]}
      />
    </main>
  )
}
`,
  )
  run('pnpm', ['run', 'build'], { cwd: monorepoApp })
  assert(
    existsSync(join(monorepoApp, 'dist/index.html')),
    'El monorepo no compiló.',
  )

  const summary = {
    stagingDir,
    tarball,
    consumerApp: appDir,
    collisionApp: collisionDir,
    textApp: textAppDir,
    monorepoApp,
    version: version.output,
    steps,
  }
  writeFileSync(
    join(stagingDir, 'summary.json'),
    `${JSON.stringify(summary, null, 2)}\n`,
  )

  process.stdout.write(
    `\nInstalación verificada en ${stagingDir}\n` +
      `  tarball: ${tarball}\n` +
      `  consumidor: ${appDir}\n` +
      `  colisión: ${collisionDir}\n` +
      `  solo-text: ${textAppDir}\n` +
      `  monorepo: ${monorepoApp}\n` +
      `  captura: ${join(stagingDir, 'consumer-desktop.png')}\n` +
      `  resumen: ${join(stagingDir, 'summary.json')}\n`,
  )
}

main().catch((error) => {
  process.stderr.write(
    `\nFalló la prueba de instalación.\n${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n` +
      `Directorio conservado: ${stagingDir}\n`,
  )
  process.exitCode = 1
})
