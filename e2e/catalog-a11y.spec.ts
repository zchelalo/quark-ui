import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

async function scan(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze()

  const summary = results.violations
    .map(
      (violation) =>
        `${violation.id} (${violation.impact ?? 'sin impacto'}): ${violation.help}\n` +
        violation.nodes
          .map((node) => `  - ${node.target.join(' ')}`)
          .join('\n'),
    )
    .join('\n')

  expect(
    results.violations,
    `${label} · ${violationCount(results.violations)} violaciones\n${summary}`,
  ).toEqual([])
}

function violationCount(violations: { id: string }[]): number {
  return violations.length
}

test('la portada no tiene violaciones WCAG A/AA', async ({ page }) => {
  await page.goto('/')
  await page.waitForTimeout(300)
  await scan(page, 'portada')
})

test('la instalación, las preferencias y el menú móvil no tienen violaciones', async ({
  page,
}) => {
  await page.goto('/#instalacion')
  await expect(
    page.getByRole('heading', { level: 2, name: 'Empieza en tu proyecto' }),
  ).toBeVisible()
  await scan(page, 'instalación')

  await page.getByRole('button', { name: 'Preferencias' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Preferencias del catálogo' }),
  ).toBeVisible()
  await scan(page, 'preferencias abiertas')
  await page.keyboard.press('Escape')

  const width = page.viewportSize()?.width ?? 1440
  if (width < 900) {
    await page.getByRole('button', { name: 'Menú' }).click()
    await expect(
      page.getByRole('dialog', { name: 'Navegación del catálogo' }),
    ).toBeVisible()
    await scan(page, 'menú móvil abierto')
  }
})

test('el formulario con errores no tiene violaciones', async ({ page }) => {
  await page.goto('/#ejemplos')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Escribe tu nombre.')).toBeVisible()
  await scan(page, 'formulario con errores')
})

test('la tabla no tiene violaciones', async ({ page }) => {
  await page.goto('/#datos')
  await expect(
    page.getByRole('table', { name: 'Personas (cliente)' }),
  ).toBeVisible()
  await scan(page, 'tabla de datos')
})

test('las marcas y temas no tienen violaciones', async ({ page }) => {
  await page.goto('/#ejemplos')
  await page.getByRole('button', { name: 'Preferencias' }).click()
  const preferences = page.getByRole('dialog', {
    name: 'Preferencias del catálogo',
  })
  await expect(preferences).toBeVisible()

  for (const brand of ['Base', 'Clínica', 'Editorial']) {
    await preferences.getByRole('button', { exact: true, name: brand }).click()

    for (const theme of ['Claro', 'Oscuro']) {
      await preferences
        .getByRole('button', { exact: true, name: theme })
        .click()
      await page.waitForTimeout(200)
      await scan(page, `${brand} · ${theme}`)
    }
  }
  await page.keyboard.press('Escape')
})

test('la ficha abierta y la densidad compacta no tienen violaciones', async ({
  page,
}) => {
  await page.goto('/#componente-button')
  await page.getByRole('button', { name: 'Preferencias' }).click()
  const preferences = page.getByRole('dialog', {
    name: 'Preferencias del catálogo',
  })
  await preferences.getByRole('button', { name: 'Compacta' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#componente-button h3')).toBeVisible()
  await scan(page, 'ficha abierta')

  await page.goto('/#componente-status-indicator')
  await expect(page.locator('#componente-status-indicator h3')).toBeVisible()
  await scan(page, 'ficha de estado')
})

test('el popover abierto no tiene violaciones', async ({ page }) => {
  await page.goto('/#ejemplos')
  await page.getByRole('button', { name: 'Abrir popover' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Acciones del proyecto' }),
  ).toBeVisible()
  await scan(page, 'popover abierto')
})

test('el menú de acciones abierto no tiene violaciones', async ({ page }) => {
  await page.goto('/#ejemplos')
  await page.getByRole('button', { name: 'Acciones del proyecto' }).click()
  await expect(
    page.getByRole('menu', { name: 'Acciones del proyecto demo' }),
  ).toBeVisible()
  await scan(page, 'menú de acciones')
})

test('el toast abierto no tiene violaciones', async ({ page }) => {
  await page.goto('/#ejemplos')
  await page.getByRole('button', { name: 'Mostrar toast' }).click()
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Los cambios del perfil se guardaron.' }),
  ).toBeVisible()
  await scan(page, 'toast abierto')
})

test('el multi select abierto no tiene violaciones', async ({ page }) => {
  await page.goto('/#ejemplos')
  await page.getByRole('button', { name: /^Habilidades:/ }).click()
  await expect(page.getByRole('listbox', { name: 'Habilidades' })).toBeVisible()
  await scan(page, 'multi select abierto')
})

test('el autocomplete abierto no tiene violaciones', async ({ page }) => {
  await page.goto('/#ejemplos')
  await page.getByRole('combobox', { name: 'Destino de ejemplo' }).fill('med')
  await expect(
    page.getByRole('listbox', { name: 'Destino de ejemplo' }),
  ).toBeVisible()
  await scan(page, 'autocomplete abierto')
})

test('el date picker abierto no tiene violaciones', async ({ page }) => {
  await page.goto('/#ejemplos')
  await page.getByRole('button', { name: /^Fecha de entrega:/ }).click()
  await expect(
    page.getByRole('dialog', { name: 'Fecha de entrega' }),
  ).toBeVisible()
  await scan(page, 'date picker abierto')
})

test('el date range picker abierto no tiene violaciones', async ({ page }) => {
  await page.goto('/#ejemplos')
  await page.getByRole('button', { name: /^Estancia de ejemplo:/ }).click()
  await expect(
    page.getByRole('dialog', { name: 'Estancia de ejemplo' }),
  ).toBeVisible()
  await scan(page, 'date range picker abierto')
})

test('el diálogo con un select abierto no tiene violaciones', async ({
  page,
}) => {
  await page.goto('/#ejemplos')
  await page.getByRole('button', { name: 'Abrir diálogo' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('combobox', { name: 'Proyecto' }).click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await scan(page, 'diálogo con select abierto')
})

test('los layouts no tienen violaciones', async ({ page }) => {
  await page.goto('/#ejemplo-auth-layout')
  await expect(
    page.getByRole('heading', { name: 'Inicia sesión' }),
  ).toBeVisible()
  await scan(page, 'auth layout')

  await page.goto('/#ejemplo-dashboard-layout')
  const card = page.locator('#ejemplo-dashboard-layout')
  await expect(
    card.getByRole('table', { name: 'Personas del panel' }),
  ).toBeVisible()
  const width = page.viewportSize()?.width ?? 1440
  if (width <= 960) {
    await card.getByRole('button', { name: 'Menú' }).click()
    await expect(
      card.getByRole('navigation', {
        name: 'Secciones del panel de ejemplo',
      }),
    ).toBeVisible()
  }
  await scan(page, 'dashboard layout')
})

test('la tabla virtualizada y la vista completa no tienen violaciones', async ({
  page,
}) => {
  await page.goto('/#ejemplo-data-table')
  await page.getByRole('button', { name: 'Virtualizado', exact: true }).click()
  await expect(
    page.getByRole('table', { name: 'Personas (virtual)' }),
  ).toBeVisible()
  await scan(page, 'tabla virtualizada')
  await page.getByRole('button', { name: 'Mostrar todas las filas' }).click()
  await expect(
    page.locator('#ejemplo-data-table tbody tr[data-row-id]'),
  ).toHaveCount(100)
  await scan(page, 'tabla virtualizada con todas las filas')
})

test('la personalización con un portal de marca abierto no tiene violaciones', async ({
  page,
}) => {
  await page.goto('/#personalizacion')
  const scope = page.locator('#personalizacion [data-brand="clinical"]')
  await scope.getByRole('combobox', { name: 'Proyecto en Clínica' }).click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await scan(page, 'personalización con portal clínico abierto')
  await page.keyboard.press('Escape')
})
