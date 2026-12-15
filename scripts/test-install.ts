import { spawn } from 'node:child_process'
import {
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
import {
  assert,
  copyFixture,
  createRunner,
  listFiles,
  sha256,
  snapshot,
} from './install-utils.js'
import {
  assertRegistryMatchesDeclarations,
  runInstallMatrix,
} from './test-install-items.js'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const workRoot = resolve('/tmp/opencode')
mkdirSync(workRoot, { recursive: true })
const stagingDir = mkdtempSync(join(workRoot, 'quark-ui-install-'))
const fixtureDir = join(rootDir, 'fixtures/vite')
const steps: { command: string; result: string }[] = []
const run = createRunner(stagingDir, steps)

const argv = process.argv.slice(2)
let selectedItem: string | undefined
let providedTarball: string | undefined
for (let index = 0; index < argv.length; index += 1) {
  const argument = argv[index]
  if (argument === '--item') {
    const value = argv[index + 1]
    assert(value, '--item necesita el nombre de un elemento.')
    selectedItem = value
    index += 1
    continue
  }
  if (argument === '--tarball') {
    const value = argv[index + 1]
    assert(value, '--tarball necesita la ruta de un archivo .tgz.')
    providedTarball = resolve(value)
    index += 1
    continue
  }
  throw new Error(`Opción desconocida: ${argument}`)
}

function prepareUnconfiguredFixture(destination: string): void {
  copyFixture(fixtureDir, destination)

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

function writeMinimalDataTableApp(directory: string): void {
  writeFileSync(
    join(directory, 'src/App.tsx'),
    `import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '@/components/organisms/data-table'

interface Row {
  id: string
  name: string
  role: string
}

const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: 'name', header: 'Nombre' },
  { accessorKey: 'role', header: 'Rol' },
]

const rows: Row[] = [
  { id: 'ada', name: 'Ada Lovelace', role: 'Diseño' },
  { id: 'grace', name: 'Grace Hopper', role: 'Frontend' },
]

export function App() {
  return (
    <main>
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        tableLabel="Equipo"
      />
    </main>
  )
}
`,
  )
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
  let tarball: string
  if (providedTarball) {
    tarball = providedTarball
    assert(existsSync(tarball), `No existe el tarball indicado: ${tarball}`)
    assert(tarball.endsWith('.tgz'), '--tarball debe apuntar a un .tgz.')
  } else {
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
    tarball = join(tarballDir, tarballName)
  }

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

  assertRegistryMatchesDeclarations(tarball, join(rootDir, 'registry/items'))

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
  const tarballSha = sha256(readFileSync(tarball))

  if (selectedItem) {
    const items = runInstallMatrix({
      stagingDir,
      tarball,
      cli,
      fixtureDir,
      steps,
      item: selectedItem,
    })
    writeFileSync(
      join(stagingDir, 'summary.json'),
      `${JSON.stringify(
        {
          stagingDir,
          tarball,
          tarballSha,
          version: version.output,
          items,
          steps,
        },
        null,
        2,
      )}\n`,
    )
    process.stdout.write(
      `\nÍtem verificado en ${stagingDir}\n` +
        `  tarball: ${tarball}\n` +
        `  sha256: ${tarballSha}\n` +
        `  ítem: ${selectedItem} · ${items[0]?.status ?? 'desconocido'}\n` +
        `  consumidor: ${items[0]?.consumer ?? stagingDir}\n` +
        `  resumen: ${join(stagingDir, 'summary.json')}\n`,
    )
    return
  }

  const appDir = join(stagingDir, 'consumer')
  copyFixture(fixtureDir, appDir)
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
    'date-range-picker',
    'otp-input',
    'file-input',
    'sidebar',
    'dashboard-layout',
    'auth-layout',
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
  assert(
    dryRun.output.includes('@tanstack/react-virtual'),
    '--dry-run no muestra la dependencia de la virtualización.',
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
    'src/components/molecules/date-range-picker/index.tsx',
    'src/components/molecules/otp-input/index.tsx',
    'src/components/molecules/file-input/index.tsx',
    'src/components/organisms/sidebar/index.tsx',
    'src/components/templates/dashboard-layout/index.tsx',
    'src/components/templates/auth-layout/index.tsx',
    'src/components/organisms/data-table/data-table-toolbar.tsx',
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
      appDependencies['@tanstack/react-table'] !== undefined &&
      appDependencies['@tanstack/react-virtual'] !== undefined,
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
      existsSync(join(appDir, 'node_modules/@tanstack/react-table')) &&
      existsSync(join(appDir, 'node_modules/@tanstack/react-virtual')),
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
    [
      'run',
      'preview',
      '--',
      '--host',
      '127.0.0.1',
      '--port',
      '5199',
      '--strictPort',
    ],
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

      const externalTable = page.getByRole('table', {
        exact: true,
        name: 'Equipo',
      })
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

      const dateRangeTrigger = page.getByRole('button', {
        name: /^Estancia:/,
      })
      await dateRangeTrigger.click()
      const dateDialog = page.getByRole('dialog', { name: 'Estancia' })
      await dateDialog.waitFor()
      await page.waitForTimeout(150)
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Enter')
      await page.waitForTimeout(100)
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Enter')
      await dateDialog.waitFor({ state: 'detached' })
      const rangeLabel =
        (await dateRangeTrigger.getAttribute('aria-label')) ?? ''
      assert(
        rangeLabel.includes('–'),
        'DateRangePicker no completó el rango por teclado.',
      )

      const firstOtp = page.getByRole('textbox', { name: 'Dígito 1 de 6' })
      await firstOtp.click()
      await page.keyboard.type('123456')
      const lastOtp = page.getByRole('textbox', { name: 'Dígito 6 de 6' })
      assert(
        (await firstOtp.inputValue()) === '1' &&
          (await lastOtp.inputValue()) === '6',
        'OtpInput no distribuyó el código escrito.',
      )
      await page.keyboard.press('Backspace')
      assert(
        (await lastOtp.inputValue()) === '',
        'OtpInput no permitió corregir el último dígito.',
      )
      await page.keyboard.type('9')
      assert(
        (await lastOtp.inputValue()) === '9',
        'OtpInput no aceptó el último dígito corregido.',
      )

      const documents = page.locator('input[type="file"][name="documents"]')
      await documents.setInputFiles({
        buffer: Buffer.from('%PDF-1.4'),
        mimeType: 'application/pdf',
        name: 'contrato.pdf',
      })
      await page.getByText('contrato.pdf').waitFor()
      await page.getByRole('button', { name: 'Enviar documentos' }).click()
      await page.getByText('Archivos en FormData: 1.').waitFor()
      await page.getByRole('button', { name: 'Quitar contrato.pdf' }).click()
      await page.getByRole('button', { name: 'Enviar documentos' }).click()
      await page.getByText('Archivos en FormData: 0.').waitFor()

      const teamTable = page.getByRole('table', { exact: true, name: 'Equipo' })
      const teamFilter = page.getByRole('searchbox', {
        name: 'Filtrar equipo',
      })
      await teamFilter.fill('Ada')
      assert(
        (await teamTable.getByRole('row').count()) === 2,
        'La toolbar de DataTable no filtró el equipo.',
      )
      await teamFilter.fill('')
      assert(
        (await teamTable.getByRole('row').count()) === 3,
        'La toolbar de DataTable no restauró las filas.',
      )
      await page.getByRole('button', { name: 'Columnas' }).click()
      const columnsDialog = page.getByRole('dialog', {
        name: 'Columnas visibles',
      })
      await columnsDialog.waitFor()
      await columnsDialog.getByRole('checkbox', { name: 'Rol' }).uncheck()
      assert(
        (await teamTable.getByRole('columnheader', { name: 'Rol' }).count()) ===
          0,
        'DataTable no ocultó la columna Rol.',
      )
      await columnsDialog.getByRole('button', { name: 'Mostrar todas' }).click()
      assert(
        (await teamTable.getByRole('columnheader', { name: 'Rol' }).count()) ===
          1,
        'DataTable no restauró la columna Rol.',
      )
      await page.keyboard.press('Escape')
      const adaCheckbox = teamTable.getByRole('checkbox', {
        name: 'Seleccionar Ada Lovelace',
      })
      await adaCheckbox.check()
      assert(await adaCheckbox.isChecked(), 'DataTable no seleccionó la fila.')
      await page.getByRole('button', { name: 'Limpiar selección' }).click()
      assert(
        !(await adaCheckbox.isChecked()),
        'DataTable no limpió la selección.',
      )

      assert(
        (await page
          .getByRole('table', { name: 'Equipo servidor' })
          .getByRole('row')
          .count()) === 3,
        'DataTable en modo servidor no renderizó sus filas.',
      )
      assert(
        (await page
          .getByRole('table', { name: 'Equipo cursor' })
          .getByRole('row')
          .count()) === 3,
        'DataTable en modo cursor no renderizó sus filas.',
      )

      const sidebarDemo = page.getByTestId('sidebar-demo')
      await sidebarDemo
        .getByRole('navigation', { name: 'Navegación de ejemplo' })
        .waitFor()
      await page
        .getByTestId('dashboard-demo')
        .getByText('Contenido del panel')
        .waitFor()
      await page
        .getByTestId('auth-demo')
        .getByText('Contenido de acceso')
        .waitFor()

      const screenshotPath = join(stagingDir, 'consumer-desktop.png')
      await page.screenshot({ path: screenshotPath, fullPage: true })

      await page.setViewportSize({ width: 360, height: 800 })
      const sidebarNav = sidebarDemo.getByRole('navigation', {
        name: 'Navegación de ejemplo',
      })
      const sidebarToggle = sidebarDemo.getByRole('button', { name: 'Menú' })
      assert(
        !(await sidebarNav.isVisible()),
        'La navegación móvil debería iniciar cerrada.',
      )
      await sidebarToggle.click()
      await sidebarNav.waitFor()
      assert(
        await sidebarNav.isVisible(),
        'Sidebar no abrió la navegación en móvil.',
      )
      await page.keyboard.press('Escape')
      await page.waitForTimeout(50)
      assert(
        !(await sidebarNav.isVisible()),
        'Sidebar no cerró la navegación con Escape.',
      )
      assert(
        await sidebarToggle.evaluate(
          (element) => element === document.activeElement,
        ),
        'Sidebar no devolvió el foco al botón de menú.',
      )

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      assert(overflow <= 1, `Desbordamiento horizontal: ${overflow}px.`)
      steps.push({
        command: 'playwright consumer',
        result: `tema ${lightTheme ?? 'light'} → dark, formulario, DateRangePicker, OtpInput, FileInput, DataTable (cliente/servidor/cursor), Sidebar y layouts OK, captura ${screenshotPath}`,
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

  const publishedToolsDir = join(stagingDir, 'tools-published')
  mkdirSync(publishedToolsDir)
  writeFileSync(
    join(publishedToolsDir, 'package.json'),
    `${JSON.stringify({ name: 'published-tools', private: true }, null, 2)}\n`,
  )
  run(
    'npm',
    [
      'install',
      '--no-audit',
      '--no-fund',
      '--loglevel=error',
      '@chelalo/quark-ui@0.2.2',
    ],
    { cwd: publishedToolsDir },
  )
  const publishedCli = join(publishedToolsDir, 'node_modules/.bin/quark-ui')
  assert(existsSync(publishedCli), 'No se instaló el CLI publicado 0.2.2.')
  const publishedVersion = run(publishedCli, ['--version'])
  assert(
    publishedVersion.output.includes('@chelalo/quark-ui 0.2.2'),
    `Versión publicada inesperada: ${publishedVersion.output}`,
  )

  const preparePublishedDataTable = (directory: string) => {
    copyFixture(fixtureDir, directory)
    run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {
      cwd: directory,
    })
    writeMinimalDataTableApp(directory)
    run(publishedCli, ['init', '--cwd', directory])
    run(publishedCli, ['add', 'data-table', '--cwd', directory])
  }

  const updateIntactDir = join(stagingDir, 'update-intact')
  preparePublishedDataTable(updateIntactDir)
  const beforeUpdate = snapshot(updateIntactDir)
  const updateIntact = run(cli, [
    'update',
    'data-table',
    '--cwd',
    updateIntactDir,
  ])
  assert(
    updateIntact.output.includes('Resultado:'),
    'update no mostró el resultado de la actualización.',
  )
  assert(
    existsSync(
      join(
        updateIntactDir,
        'src/components/organisms/data-table/data-table-toolbar.tsx',
      ),
    ),
    'update no añadió los archivos nuevos de DataTable.',
  )
  const updatedPackage = JSON.parse(
    readFileSync(join(updateIntactDir, 'package.json'), 'utf8'),
  ) as { dependencies?: Record<string, string> }
  assert(
    updatedPackage.dependencies?.['@tanstack/react-virtual'] !== undefined,
    'update no añadió @tanstack/react-virtual.',
  )
  assert(
    JSON.stringify(beforeUpdate) !== JSON.stringify(snapshot(updateIntactDir)),
    'update no actualizó ningún archivo.',
  )
  const updatedDiff = run(cli, ['diff', 'data-table', '--cwd', updateIntactDir])
  assert(
    updatedDiff.output.includes('sin cambios'),
    'diff no reconoce DataTable actualizada.',
  )
  const updatedDoctor = run(cli, ['doctor', '--cwd', updateIntactDir])
  assert(
    updatedDoctor.status === 0 && updatedDoctor.output.includes('0 errores'),
    `doctor falló tras actualizar DataTable:\n${updatedDoctor.output}`,
  )
  const afterUpdate = snapshot(updateIntactDir)
  const updateAgain = run(cli, [
    'update',
    'data-table',
    '--cwd',
    updateIntactDir,
  ])
  assert(
    updateAgain.output.includes('0 creados, 0 actualizados') &&
      JSON.stringify(afterUpdate) === JSON.stringify(snapshot(updateIntactDir)),
    'La segunda actualización de DataTable no fue idempotente.',
  )
  run('npm', ['run', 'build'], { cwd: updateIntactDir })
  assert(
    existsSync(join(updateIntactDir, 'dist/index.html')),
    'La app actualizada desde 0.2.2 no compiló.',
  )

  const updateCustomDir = join(stagingDir, 'update-customized')
  preparePublishedDataTable(updateCustomDir)
  const customizedTablePath = join(
    updateCustomDir,
    'src/components/organisms/data-table/data-table.module.css',
  )
  writeFileSync(
    customizedTablePath,
    `${readFileSync(customizedTablePath, 'utf8')}\n/* Ajuste local del consumidor. */\n`,
  )
  const customizedTableBefore = snapshot(updateCustomDir)
  const updateCustom = run(
    cli,
    ['update', 'data-table', '--cwd', updateCustomDir],
    {
      allowFailure: true,
    },
  )
  assert(
    updateCustom.status === 2 &&
      updateCustom.output.includes('modificado localmente'),
    `update no bloqueó la copia personalizada:\n${updateCustom.output}`,
  )
  assert(
    JSON.stringify(customizedTableBefore) ===
      JSON.stringify(snapshot(updateCustomDir)),
    'update modificó archivos pese al conflicto local.',
  )
  const proposalDir = join(stagingDir, 'update-proposal')
  const proposal = run(cli, [
    'diff',
    'data-table',
    '--export',
    proposalDir,
    '--cwd',
    updateCustomDir,
  ])
  assert(
    proposal.output.includes('Propuesta exportada:'),
    'diff --export no generó la propuesta de actualización.',
  )
  assert(
    existsSync(
      join(
        proposalDir,
        'src/components/organisms/data-table/data-table-toolbar.tsx',
      ),
    ),
    'La propuesta no incluye los archivos nuevos de DataTable.',
  )
  assert(
    JSON.stringify(customizedTableBefore) ===
      JSON.stringify(snapshot(updateCustomDir)),
    'diff --export modificó la app personalizada.',
  )
  steps.push({
    command: 'update DataTable desde npm 0.2.2',
    result:
      'consumidor intacto actualizado y compilado; consumidor personalizado protegido y propuesta exportada',
  })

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
  writeFileSync(
    join(configureDir, 'src/app/typography.css'),
    `.fontSizeSm {
  font-size: var(--font-size-sm);
}
`,
  )
  const typographyBefore = readFileSync(
    join(configureDir, 'src/app/typography.css'),
    'utf8',
  )
  const typographyInit = run(cli, ['init', '--cwd', configureDir])
  assert(
    typographyInit.output.includes('typography.css') &&
      typographyInit.output.includes('quark-ui diff text --export'),
    `init no avisó de la tipografía incompleta:\n${typographyInit.output}`,
  )
  const typographyDoctor = run(cli, ['doctor', '--cwd', configureDir])
  assert(
    typographyDoctor.output.includes('typography.css') &&
      typographyDoctor.output.includes('no incluye'),
    `doctor no avisó de la tipografía incompleta:\n${typographyDoctor.output}`,
  )
  assert(
    readFileSync(join(configureDir, 'src/app/typography.css'), 'utf8') ===
      typographyBefore,
    'El diagnóstico tipográfico modificó la hoja del consumidor.',
  )
  steps.push({
    command: 'diagnóstico de typography.css en consumidor',
    result: 'init y doctor avisan sin modificar la hoja personalizada',
  })

  steps.push({
    command: 'init --configure en app Vite sin preparar',
    result: 'alias, tokens, import, add y build verificados',
  })

  const collisionDir = join(stagingDir, 'collision')
  copyFixture(fixtureDir, collisionDir)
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

  const monorepoDir = join(stagingDir, 'monorepo')
  const monorepoApp = join(monorepoDir, 'apps/web')
  mkdirSync(join(monorepoDir, 'apps'), { recursive: true })
  copyFixture(fixtureDir, monorepoApp)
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

  const items = runInstallMatrix({
    stagingDir,
    tarball,
    cli,
    fixtureDir,
    steps,
  })

  const summary = {
    stagingDir,
    tarball,
    tarballSha,
    consumerApp: appDir,
    collisionApp: collisionDir,
    monorepoApp,
    items,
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
      `  sha256: ${tarballSha}\n` +
      `  consumidor: ${appDir}\n` +
      `  colisión: ${collisionDir}\n` +
      `  monorepo: ${monorepoApp}\n` +
      `  ítems: ${items.filter((item) => item.status === 'passed').length}/${items.length}\n` +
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
