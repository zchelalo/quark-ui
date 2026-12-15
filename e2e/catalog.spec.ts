import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'

const documentedComponents = readdirSync(join(process.cwd(), 'registry/items'))
  .filter((entry) => entry.endsWith('.json'))
  .map(
    (entry) =>
      (
        JSON.parse(
          readFileSync(join(process.cwd(), 'registry/items', entry), 'utf8'),
        ) as { name: string }
      ).name,
  )
  .filter(
    (name) =>
      !name.startsWith('theme-') &&
      !['control-surface', 'floating-panel', 'overlay-layer'].includes(name),
  )
  .sort()

test('cambia tema, marca y envía el formulario', async ({ page }, testInfo) => {
  await page.goto('/#ejemplos')

  const html = page.locator('html')
  const primaryButton = page.getByRole('button', { name: 'Continuar' })
  const preferences = page.getByRole('dialog', {
    name: 'Preferencias del catálogo',
  })
  const preferencesButton = page.getByRole('button', { name: 'Preferencias' })

  await preferencesButton.click()
  await expect(preferences).toBeVisible()

  await preferences.getByRole('button', { exact: true, name: 'Claro' }).click()
  await expect(html).toHaveAttribute('data-theme', 'light')
  await page.waitForTimeout(250)
  const lightButton = await primaryButton.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  )

  await preferences.getByRole('button', { exact: true, name: 'Oscuro' }).click()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.waitForTimeout(250)
  const darkButton = await primaryButton.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  )
  expect(darkButton).not.toBe(lightButton)

  await preferences
    .getByRole('button', { exact: true, name: 'Editorial' })
    .click()
  await expect(html).toHaveAttribute('data-brand', 'editorial')
  await page.waitForTimeout(250)
  const editorialButton = await primaryButton.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  )
  expect(editorialButton).not.toBe(darkButton)

  await preferences
    .getByRole('button', { exact: true, name: 'Clínica' })
    .click()
  await expect(html).toHaveAttribute('data-brand', 'clinical')
  await preferences.getByRole('button', { exact: true, name: 'Base' }).click()
  await expect(html).not.toHaveAttribute('data-brand', /.*/)
  await preferences.getByRole('button', { exact: true, name: 'Claro' }).click()
  await page.waitForTimeout(250)

  await page.keyboard.press('Escape')
  await expect(preferences).not.toBeVisible()
  await expect(preferencesButton).toBeFocused()

  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Escribe tu nombre.')).toBeVisible()
  await expect(page.getByText('Usa al menos 8 caracteres.')).toBeVisible()

  const consentError = page.getByText('Acepta los términos para continuar.')
  await expect(consentError).toBeVisible()
  const consentStyle = await consentError.evaluate((element) => {
    const row = element.parentElement?.querySelector('label')
    const errorBox = element.getBoundingClientRect()
    const rowBox = row?.getBoundingClientRect()
    return {
      color: getComputedStyle(element).color,
      gap: rowBox ? errorBox.top - rowBox.bottom : 0,
    }
  })
  expect(consentStyle.color).toBe('rgb(180, 35, 24)')
  expect(consentStyle.gap).toBeGreaterThanOrEqual(7.5)

  const iconCenters = await page
    .getByRole('button', { name: 'Añadir recordatorio' })
    .evaluate((element) => {
      const button = element.getBoundingClientRect()
      const icon = element.querySelector('svg')?.getBoundingClientRect()
      if (!icon) return null
      return {
        dx: icon.left + icon.width / 2 - (button.left + button.width / 2),
        dy: icon.top + icon.height / 2 - (button.top + button.height / 2),
      }
    })
  expect(iconCenters).not.toBeNull()
  expect(Math.abs(iconCenters?.dx ?? 0)).toBeLessThanOrEqual(1)
  expect(Math.abs(iconCenters?.dy ?? 0)).toBeLessThanOrEqual(1)

  await page.getByLabel('Nombre').fill('Ada Lovelace')
  const password = page.getByRole('textbox', { name: /Contraseña/ })
  await password.fill('secreto123')
  await page.getByRole('checkbox', { name: /Acepto/ }).check()
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(
    page.getByText('Perfil guardado para Ada Lovelace.'),
  ).toBeVisible()
  await expect(consentError).toHaveCount(0)

  const profileForm = page.locator('#profile-form')
  await profileForm.getByRole('button', { name: 'Mostrar contraseña' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await expect(password).toHaveValue('secreto123')
  await profileForm.getByRole('button', { name: 'Ocultar contraseña' }).click()
  await expect(password).toHaveAttribute('type', 'password')

  await testInfo.attach('catalog', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  })
})

test('radio group selecciona con puntero y teclado', async ({ page }) => {
  await page.goto('/#ejemplos')

  const group = page.getByRole('group', { name: 'Plan de facturación' })
  const monthly = group.getByRole('radio', { name: 'Mensual' })
  const annual = group.getByRole('radio', { name: 'Anual' })
  const enterprise = group.getByRole('radio', { name: 'Empresa' })

  await expect(monthly).toBeChecked()
  await expect(enterprise).toBeDisabled()

  await group.getByText('Anual', { exact: true }).click()
  await expect(annual).toBeChecked()
  await expect(monthly).not.toBeChecked()

  await monthly.focus()
  await page.keyboard.press('ArrowDown')
  await expect(annual).toBeFocused()
  await expect(annual).toBeChecked()
})

test('switch alterna con puntero y teclado', async ({ page }) => {
  await page.goto('/#ejemplos')

  const weekly = page.getByRole('switch', { name: 'Resumen semanal' })
  const compact = page.getByRole('switch', {
    name: 'Modo compacto de la demo',
  })
  const disabled = page.getByRole('switch', {
    name: 'Avisos deshabilitados',
  })

  await expect(weekly).toBeChecked()
  await expect(disabled).toBeDisabled()

  await page.getByText('Modo compacto de la demo').click()
  await expect(compact).toBeChecked()

  await compact.focus()
  await page.keyboard.press(' ')
  await expect(compact).not.toBeChecked()
})

test('alert muestra estados y se puede cerrar', async ({ page }) => {
  await page.goto('/#ejemplos')

  await expect(page.getByText('Tema pendiente')).toBeVisible()
  await expect(page.getByText('Instalación completada')).toBeVisible()
  const warning = page
    .getByRole('status')
    .filter({ hasText: 'Hay archivos modificados' })
  await expect(warning).toBeVisible()
  await expect(
    warning.getByRole('button', { name: 'Revisar conflictos' }),
  ).toBeVisible()

  await warning.getByRole('button', { name: 'Cerrar aviso' }).click()
  await expect(warning).not.toBeVisible()
})

test('toast aparece, ofrece una acción y se cierra', async ({ page }) => {
  await page.goto('/#ejemplos')

  await page.getByRole('button', { name: 'Mostrar toast' }).click()
  const toast = page
    .getByRole('status')
    .filter({ hasText: 'Los cambios del perfil se guardaron.' })
  await expect(toast).toBeVisible()
  await expect(toast).toHaveAttribute('data-variant', 'success')
  await expect(toast.getByRole('button', { name: 'Deshacer' })).toBeVisible()

  const appearance = await toast.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      hasIcon: element.querySelector('svg') !== null,
      leftColor: style.borderInlineStartColor,
      leftWidth: style.borderInlineStartWidth,
      topColor: style.borderTopColor,
      topWidth: style.borderTopWidth,
    }
  })
  expect(appearance.hasIcon).toBe(true)
  expect(appearance.leftWidth).toBe(appearance.topWidth)
  expect(appearance.leftColor).toBe(appearance.topColor)

  await toast.getByRole('button', { name: 'Cerrar notificación' }).click()
  await expect(toast).not.toBeVisible()
})

test('la demo de toast permite personalizar tipo y posición', async ({
  page,
}) => {
  await page.goto('/#ejemplos')
  const width = page.viewportSize()?.width ?? 1440
  const variant = page.getByRole('combobox', { name: 'Tipo' })
  const placement = page.getByRole('combobox', { name: 'Posición' })

  await expect(placement).toContainText(width < 480 ? 'Abajo' : 'Abajo derecha')
  await variant.click()
  for (const label of ['Información', 'Éxito', 'Aviso', 'Error']) {
    await expect(page.getByRole('option', { name: label })).toBeVisible()
  }
  await page.getByRole('option', { name: 'Error' }).click()

  await placement.click()
  if (width < 480) {
    await page.getByRole('option', { name: 'Arriba', exact: true }).click()
  } else {
    await page.getByRole('option', { name: 'Arriba derecha' }).click()
  }

  await page.getByRole('button', { name: 'Mostrar toast' }).click()
  const toast = page
    .getByRole('status')
    .filter({ hasText: 'No se pudo guardar' })
  const expectedPlacement = width < 480 ? 'top-start' : 'top-end'
  await expect(toast).toBeVisible()
  await expect(toast).toHaveAttribute('data-variant', 'danger')
  await expect(toast).toHaveAttribute('data-placement', expectedPlacement)
  const box = await toast.boundingBox()
  const viewport = page.viewportSize()
  expect(box).not.toBeNull()
  expect(box?.x ?? 0).toBeGreaterThanOrEqual(0)
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
    (viewport?.width ?? 0) + 1,
  )
  expect(box?.y ?? 0).toBeLessThan(100)
  await toast.getByRole('button', { name: 'Cerrar notificación' }).click()
  await expect(toast).not.toBeVisible()
})

test('avatar muestra iniciales, tamaños y forma', async ({ page }) => {
  await page.goto('/#ejemplos')

  const ada = page.getByRole('img', { name: 'Ada Lovelace' })
  await expect(ada).toBeVisible()
  await expect(ada).toHaveText('AL')

  const square = page
    .getByRole('img', { name: 'Equipo de diseño' })
    .locator('..')
  await expect(square).toHaveAttribute('data-size', 'lg')
  await expect(square).toHaveAttribute('data-shape', 'square')
})

test('empty state muestra título, descripción y acción', async ({ page }) => {
  await page.goto('/#ejemplos')

  await expect(
    page.getByRole('heading', { level: 3, name: 'Sin proyectos todavía' }),
  ).toBeVisible()
  await expect(
    page.getByText(
      'Cuando crees uno aparecerá aquí con sus archivos y dependencias.',
    ),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Crear proyecto' }),
  ).toBeVisible()
})

test('status indicator muestra tonos y conserva la etiqueta en solo punto', async ({
  page,
}) => {
  await page.goto('/#composicion')

  const indicators = page.locator('#composicion [data-tone]')
  await expect(indicators).toHaveCount(5)
  await expect(
    page.locator('#composicion [data-tone="success"]'),
  ).toContainText('Operativo')
  await expect(
    page.locator('#composicion [data-tone="warning"]'),
  ).toContainText('Degradado')
  await expect(page.locator('#composicion [data-tone="danger"]')).toContainText(
    'Error',
  )
  await expect(
    page.locator('#composicion [data-tone="info"]:not([data-dot-only])'),
  ).toContainText('Información')
  await expect(page.getByText('Solo punto', { exact: true })).toBeVisible()

  const dotOnly = page.locator('#composicion [data-dot-only="true"]')
  await expect(dotOnly).toHaveCount(1)
  await expect(dotOnly).toHaveAttribute('data-tone', 'info')
  const hiddenLabel = dotOnly.getByText('Estado informativo')
  await expect(hiddenLabel).toHaveCount(1)
  const labelSize = await hiddenLabel.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return { height: rect.height, width: rect.width }
  })
  expect(labelSize.height).toBeLessThanOrEqual(2)
  expect(labelSize.width).toBeLessThanOrEqual(2)

  const dotColors = await page
    .locator('#composicion [data-tone]')
    .evaluateAll((elements) =>
      elements.map((element) => {
        const dot = element.querySelector('span')
        return dot ? getComputedStyle(dot).backgroundColor : ''
      }),
    )
  expect(new Set(dotColors).size).toBe(4)
})

test('multi select filtra, selecciona y quita etiquetas', async ({ page }) => {
  await page.goto('/#ejemplos')

  const trigger = page.getByRole('button', { name: /^Habilidades:/ })
  await expect(trigger).toHaveAccessibleName('Habilidades: 2 seleccionados')
  await trigger.click()

  const listbox = page.getByRole('listbox', { name: 'Habilidades' })
  await expect(listbox).toBeVisible()
  await expect(listbox).toHaveAttribute('aria-multiselectable', 'true')
  await expect(
    listbox.getByRole('option', { name: 'Datos (no disponible)' }),
  ).toHaveAttribute('aria-disabled', 'true')

  await page.getByRole('searchbox', { name: 'Buscar opciones' }).fill('cal')
  await expect(listbox.getByRole('option')).toHaveCount(1)
  await listbox.getByRole('option', { name: 'Calidad' }).click()
  await expect(trigger).toHaveAccessibleName('Habilidades: 3 seleccionados')

  await page.getByRole('button', { name: 'Quitar Diseño' }).click()
  await expect(trigger).toHaveAccessibleName('Habilidades: 2 seleccionados')

  await page.keyboard.press('Escape')
  await expect(listbox).not.toBeVisible()
  await expect(trigger).toBeFocused()
})

test('autocomplete filtra sugerencias y selecciona con teclado', async ({
  page,
}) => {
  await page.goto('/#ejemplos')

  const input = page.getByRole('combobox', { name: 'Destino de ejemplo' })
  await input.fill('med')

  const listbox = page.getByRole('listbox', { name: 'Destino de ejemplo' })
  await expect(listbox).toBeVisible()
  await expect(listbox.getByRole('option')).toHaveCount(1)
  await expect(listbox.getByRole('option', { name: /Medellín/ })).toBeVisible()

  await input.press('ArrowDown')
  await expect(
    listbox.getByRole('option', { name: /Medellín/ }),
  ).toHaveAttribute('aria-selected', 'true')
  await input.press('Enter')

  await expect(input).toHaveValue('Medellín')
  await expect(listbox).not.toBeVisible()
  await expect(page.getByText('Ciudad elegida: Medellín.')).toBeVisible()
})

test('date picker abre el calendario y elige hoy', async ({ page }) => {
  await page.goto('/#ejemplos')

  const trigger = page.getByRole('button', { name: /^Fecha de entrega:/ })
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: 'Fecha de entrega' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('table')).toBeVisible()

  const today = dialog.locator('[aria-current="date"]')
  await expect(today).toHaveCount(1)
  await today.click()

  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.getByText(/^Fecha elegida:/)).toBeVisible()
})

test('date picker compacto alinea la cabecera con los días', async ({
  page,
}) => {
  await page.goto('/#ejemplos')
  const trigger = page.getByRole('button', { name: /^Fecha de entrega:/ })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Fecha de entrega' })
  await expect(dialog).toBeVisible()

  const firstHeader = await dialog
    .locator('thead th')
    .first()
    .evaluate((element) => element.textContent?.trim())
  expect(firstHeader).toMatch(/^lu/i)
  await expect(
    dialog.locator('tbody tr').first().locator('td button').first(),
  ).toHaveAttribute('aria-label', /^lunes/i)

  const panelBox = await dialog.boundingBox()
  const dayBox = await dialog.locator('[aria-current="date"]').boundingBox()
  const width = page.viewportSize()?.width ?? 1440
  const viewport = page.viewportSize()
  expect(panelBox).not.toBeNull()
  expect(dayBox).not.toBeNull()
  expect(panelBox?.width ?? 0).toBeLessThanOrEqual(
    Math.min(320, (viewport?.width ?? 0) - 32) + 1,
  )
  expect(dayBox?.height ?? 0).toBeLessThanOrEqual(width <= 480 ? 34 : 38)
  expect(dayBox?.height ?? 0).toBeGreaterThanOrEqual(24)
  expect(dayBox?.width ?? 0).toBeGreaterThanOrEqual(24)
})

test('date range picker selecciona inicio y fin', async ({ page }) => {
  await page.goto('/#ejemplo-date-range-picker')
  const trigger = page.getByRole('button', {
    name: /^Estancia de ejemplo:/,
  })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Estancia de ejemplo' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('table')).toBeVisible()

  const days = dialog.locator('tbody button:not([disabled])')
  await days.first().click()
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Elige la fecha de fin.')).toBeVisible()
  await days.last().click()
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAccessibleName(/–/)
  await expect(page.getByText(/^Rango elegido:/)).toBeVisible()
})

test('file input lista, agrega y quita archivos', async ({ page }) => {
  await page.goto('/#ejemplo-file-input')
  const input = page.locator('#ejemplo-file-input input[type="file"]')
  await input.setInputFiles([
    {
      buffer: Buffer.from('%PDF-1.4'),
      mimeType: 'application/pdf',
      name: 'contrato.pdf',
    },
    { buffer: Buffer.from('png'), mimeType: 'image/png', name: 'captura.png' },
  ])
  await expect(page.getByText('contrato.pdf')).toBeVisible()
  await expect(page.getByText('captura.png')).toBeVisible()
  await expect(page.getByText('2 archivos seleccionados.')).toBeVisible()

  await page.getByRole('button', { name: 'Quitar contrato.pdf' }).click()
  await expect(page.getByText('contrato.pdf')).not.toBeVisible()
  await expect(page.getByText('captura.png')).toBeVisible()
  await expect(page.getByText('1 archivo seleccionado.')).toBeVisible()
})

test('otp input avanza y completa el código', async ({ page }) => {
  await page.goto('/#ejemplo-otp-input')
  const first = page.getByRole('textbox', { name: 'Dígito 1 de 6' })
  await first.click()
  await page.keyboard.type('123456')
  await expect(
    page.getByRole('textbox', { name: 'Dígito 6 de 6' }),
  ).toHaveValue('6')
  await expect(page.getByText('Código completo: 123456.')).toBeVisible()
})

test('react hook form muestra errores y envía valores', async ({ page }) => {
  await page.goto('/#ejemplos')

  await page.getByRole('button', { name: 'Suscribirme' }).click()
  await expect(page.getByText('Escribe un correo.')).toBeVisible()

  await page.getByLabel('Correo').fill('ada@ejemplo.com')
  await page
    .getByRole('checkbox', { name: 'Quiero recibir novedades.' })
    .check()
  await page.getByRole('button', { name: 'Suscribirme' }).click()
  await expect(
    page.getByText('Suscrito: ada@ejemplo.com · con boletín.'),
  ).toBeVisible()
})

test('el hover optativo crece sin mover al vecino', async ({ page }) => {
  await page.goto('/#ejemplos')

  const scaled = page.getByRole('button', { name: 'Realce con escala' })
  const neighbor = page.getByRole('button', { name: 'Vecino estable' })
  const widthBefore = (await scaled.boundingBox())?.width ?? 0
  const neighborBefore = (await neighbor.boundingBox())?.x ?? 0

  await scaled.hover()
  await page.waitForTimeout(200)

  const widthAfter = (await scaled.boundingBox())?.width ?? 0
  const neighborAfter = (await neighbor.boundingBox())?.x ?? 0
  expect(widthAfter).toBeGreaterThan(widthBefore)
  expect(neighborAfter).toBe(neighborBefore)
  await expect(scaled).toHaveCSS('transform', 'matrix(1.03, 0, 0, 1.03, 0, 0)')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await scaled.hover()
  await expect(scaled).toHaveCSS('transform', 'none')
})

test('select, diálogo, tooltip y acordeón funcionan con teclado', async ({
  page,
}) => {
  await page.goto('/#ejemplos')

  const status = page.getByRole('combobox', { name: 'Estado' })
  await status.click()
  await page.getByRole('option', { name: 'Pausado' }).click()
  await expect(status).toContainText('Pausado')

  const city = page.getByRole('combobox', { name: 'Ciudad' })
  await city.click()
  await page.getByRole('searchbox', { name: 'Buscar opciones' }).fill('mex')
  await page.getByRole('option', { name: 'Ciudad de México' }).click()
  await expect(city).toContainText('Ciudad de México')

  const person = page.getByRole('combobox', { name: 'Responsable' })
  await person.click()
  await expect(page.getByRole('option', { name: 'Ada Lovelace' })).toBeVisible()
  const remoteSearch = page.getByRole('searchbox', { name: 'Buscar opciones' })
  await remoteSearch.fill('error')
  await expect(
    page.getByText('No se pudieron cargar las opciones.'),
  ).toBeVisible()
  await page.keyboard.press('Tab')
  const retry = page.getByRole('button', { name: 'Reintentar' })
  await expect(retry).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(remoteSearch).toBeFocused()
  await expect(page.getByRole('option', { name: 'Ada Lovelace' })).toBeVisible()
  await page.getByRole('option', { name: 'Grace Hopper' }).click()
  await expect(person).toContainText('Grace Hopper')

  const add = page.getByRole('button', { name: 'Añadir recordatorio' })
  await add.hover()
  await expect(page.getByRole('tooltip')).toHaveText(
    'Añade un recordatorio a la demo.',
  )
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).toHaveCount(0)

  const accordion = page.getByRole('button', {
    name: '¿Los temas son obligatorios?',
  })
  await expect(accordion).toHaveAttribute('aria-expanded', 'false')
  await accordion.click()
  await expect(accordion).toHaveAttribute('aria-expanded', 'true')
  const panelId = await accordion.getAttribute('aria-controls')
  const accordionPanel = page.locator(`#${panelId}`)
  await expect(accordionPanel).toHaveAttribute('data-state', 'open')
  await page.waitForTimeout(250)
  expect((await accordionPanel.boundingBox())?.height ?? 0).toBeGreaterThan(0)
  expect(
    await accordionPanel.evaluate(
      (element) => getComputedStyle(element).transitionProperty,
    ),
  ).toContain('grid-template-rows')

  const opener = page.getByRole('button', { name: 'Abrir diálogo' })
  const mainWidthBefore = (await page.locator('main').boundingBox())?.width ?? 0
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollbarGutter,
    ),
  ).toBe('stable')
  await opener.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Cerrar' })).toBeFocused()
  const scrollBefore = await page.evaluate(() => window.scrollY)
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  expect((await page.locator('main').boundingBox())?.width ?? 0).toBeCloseTo(
    mainWidthBefore,
    0,
  )
  await expect(dialog).toHaveAttribute('data-state', 'open')
  const outerDialog = await dialog.evaluate((element) => ({
    clientHeight: element.clientHeight,
    overflowY: getComputedStyle(element).overflowY,
    scrollHeight: element.scrollHeight,
  }))
  expect(outerDialog.overflowY).toBe('visible')
  expect(outerDialog.scrollHeight).toBeLessThanOrEqual(
    outerDialog.clientHeight + 4,
  )

  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press('Tab')
    expect(
      await page.evaluate(
        () => document.activeElement?.closest('dialog') !== null,
      ),
    ).toBe(true)
  }

  const dialogSelect = dialog.getByRole('combobox', { name: 'Proyecto' })
  await dialogSelect.click()
  await page.getByRole('searchbox', { name: 'Buscar opciones' }).fill('bra')
  await page.getByRole('option', { name: 'Bravo' }).click()
  await expect(dialogSelect).toContainText('Bravo')

  await dialogSelect.click()
  await page.waitForTimeout(100)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveAttribute('data-state', 'closed')
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(opener).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
  expect((await page.locator('main').boundingBox())?.width ?? 0).toBeCloseTo(
    mainWidthBefore,
    0,
  )
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(scrollBefore, 0)

  await accordion.click()
  await page.waitForTimeout(250)
  await expect(accordionPanel).toHaveAttribute('data-state', 'closed')
  expect((await accordionPanel.boundingBox())?.height ?? 0).toBe(0)
  expect(
    await accordionPanel.evaluate((element) => (element as HTMLElement).inert),
  ).toBe(true)
})

test('tabs responde a flechas, Home, End y omite deshabilitadas', async ({
  page,
}) => {
  await page.goto('/#ejemplos')

  const preview = page.getByRole('tab', { name: 'Vista previa' })
  const code = page.getByRole('tab', { name: 'Código' })
  const notes = page.getByRole('tab', { name: 'Notas' })

  await expect(preview).toHaveAttribute('aria-selected', 'true')
  await expect(preview).toHaveAttribute('tabindex', '0')
  await expect(notes).toBeDisabled()

  await preview.focus()
  await page.keyboard.press('ArrowRight')
  await expect(code).toBeFocused()
  await expect(code).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tabpanel', { name: 'Código' })).toBeVisible()

  await page.keyboard.press('End')
  await expect(code).toBeFocused()
  await page.keyboard.press('Home')
  await expect(preview).toBeFocused()
  await expect(preview).toHaveAttribute('aria-selected', 'true')
})

test('popover abre con foco, ignora clics internos y cierra con Escape', async ({
  page,
}) => {
  await page.goto('/#ejemplos')

  const trigger = page.getByRole('button', { name: 'Abrir popover' })
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: 'Acciones del proyecto' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Aplicar' })).toBeFocused()

  await dialog.getByRole('button', { name: 'Aplicar' }).click()
  await expect(dialog).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
})

test('action menu recorre acciones y cierra al seleccionar', async ({
  page,
}) => {
  await page.goto('/#ejemplos')

  const trigger = page.getByRole('button', {
    name: 'Acciones del proyecto',
  })
  await trigger.click()

  const menu = page.getByRole('menu', {
    name: 'Acciones del proyecto demo',
  })
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: /Editar/ })).toBeFocused()

  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('menuitem', { name: /Duplicar/ })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('menuitem', { name: /Eliminar/ })).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(menu).not.toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.getByText('Acción elegida: Eliminar.')).toBeVisible()

  await trigger.click()
  await page.keyboard.press('Escape')
  await expect(menu).not.toBeVisible()
  await expect(trigger).toBeFocused()
})

test('breadcrumbs enlaza la ruta y marca la página actual', async ({
  page,
}) => {
  await page.goto('/#ejemplos')

  const nav = page.getByRole('navigation', { name: 'Migas de pan' })
  await expect(nav).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Inicio' })).toHaveAttribute(
    'href',
    '#inicio',
  )
  await expect(nav.getByText('Breadcrumbs')).toHaveAttribute(
    'aria-current',
    'page',
  )

  await nav.getByRole('link', { name: 'Componentes' }).click()
  await expect(page).toHaveURL(/#componentes$/)
})

test('data table, etiquetas largas y scrollbars finas', async ({ page }) => {
  await page.goto('/#ejemplos')

  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollbarWidth,
    ),
  ).toBe('thin')

  const city = page.getByRole('combobox', { name: 'Ciudad' })
  await city.click()
  const citySearch = page.getByRole('searchbox', { name: 'Buscar opciones' })
  await citySearch.fill('deliberadamente')
  const longOption = page.getByRole('option', {
    name: /nombre deliberadamente largo/,
  })
  await expect(longOption).toBeVisible()
  const longBox = await longOption.boundingBox()
  expect(longBox?.height ?? 0).toBeGreaterThan(50)
  await longOption.click()
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1)

  await city.click()
  await citySearch.fill('sin-espacios')
  await page.getByRole('option', { name: /Ciudad-sin-espacios/ }).click()
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1)

  const table = page.getByRole('table', { name: 'Personas (cliente)' })
  await expect(table).toBeVisible()
  expect(await table.getByRole('row').count()).toBe(11)
  await expect(page.getByText('Página 1 de 3')).toBeVisible()

  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(page.getByText('Página 2 de 3')).toBeVisible()
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(page.getByText('Página 3 de 3')).toBeVisible()
  expect(await table.getByRole('row').count()).toBe(4)

  for (let index = 0; index < 3; index += 1) {
    await table.getByRole('button', { name: 'Eliminar' }).first().click()
  }
  await expect(page.getByText('Página 3 de 3')).toHaveCount(0)
  expect(await table.getByRole('row').count()).toBe(11)

  const filter = page.getByRole('searchbox', { name: 'Filtrar personas' })
  await filter.fill('Persona 20')
  expect(await table.getByRole('row').count()).toBe(2)
  await filter.fill('')

  const columnsButton = page.getByRole('button', { name: 'Columnas' })
  await columnsButton.click()
  const columnsDialog = page.getByRole('dialog', {
    name: 'Columnas visibles',
  })
  await columnsDialog.getByRole('checkbox', { name: 'Ciudad' }).uncheck()
  await expect(table.getByRole('columnheader', { name: 'Ciudad' })).toHaveCount(
    0,
  )
  const firstRow = table.locator('tbody tr').first()
  await expect(firstRow).not.toContainText('Bogotá')
  await expect(firstRow.locator('td')).toHaveCount(4)
  await columnsDialog.getByRole('button', { name: 'Mostrar todas' }).click()
  await expect(
    table.getByRole('columnheader', { name: 'Ciudad' }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(columnsDialog).toHaveCount(0)
  await expect(columnsButton).toBeFocused()

  await page.getByRole('button', { name: 'Servidor', exact: true }).click()
  const serverTable = page.getByRole('table', { name: 'Personas (servidor)' })
  await expect(page.getByText('Página 1 de 5')).toBeVisible()
  expect(await serverTable.getByRole('row').count()).toBe(11)
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(page.getByText('Página 2 de 5')).toBeVisible()
  const serverSearch = page.getByRole('searchbox', {
    name: 'Buscar en servidor',
  })
  await serverSearch.fill('Registro 45')
  await expect(
    page.locator('#ejemplo-data-table').getByText('Página 1 de 1'),
  ).toBeVisible()
  expect(await serverTable.getByRole('row').count()).toBe(2)
  await serverSearch.fill('')
  await expect(page.getByText('Página 1 de 5')).toBeVisible()

  await page.getByRole('button', { name: 'Simular error' }).click()
  await expect(
    page.getByText('No se pudo cargar esta página del servidor.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(
    page.getByText('No se pudo cargar esta página del servidor.'),
  ).toHaveCount(0)

  await page.getByRole('button', { name: 'Cursor', exact: true }).click()
  const cursorTable = page.getByRole('table', { name: 'Personas (cursor)' })
  await expect(page.getByText('5 en esta página')).toBeVisible()
  expect(await cursorTable.getByRole('row').count()).toBe(6)
  const previous = page.getByRole('button', { name: 'Anterior' })
  const next = page.getByRole('button', { name: 'Siguiente' })
  await expect(previous).toBeVisible()
  await expect(next).toBeVisible()
  await expect(previous).toBeDisabled()
  await expect(next).toBeEnabled()
  await next.click()
  await expect(previous).toBeEnabled()
  await expect(
    cursorTable.getByRole('row').nth(1).getByText('Cursor 06'),
  ).toBeVisible()
  await next.click()
  await expect(next).toBeDisabled()
  await expect(previous).toBeEnabled()

  if ((page.viewportSize()?.width ?? 0) <= 360) {
    const scrollable = await cursorTable.evaluate(
      (element) =>
        (element.parentElement?.scrollWidth ?? 0) >
        (element.parentElement?.clientWidth ?? 0),
    )
    expect(scrollable).toBe(true)
  }

  await page.getByRole('button', { name: 'Abrir diálogo' }).click()
  await page.waitForTimeout(100)
  const dialogScrollbars = await page
    .getByRole('dialog')
    .evaluate((element) => {
      const scrollable = Array.from(element.querySelectorAll('*')).find(
        (node) => getComputedStyle(node).overflowY === 'auto',
      )
      if (!scrollable) return null
      const computed = getComputedStyle(scrollable)
      return {
        gutter: computed.scrollbarGutter,
        width: computed.scrollbarWidth,
      }
    })
  expect(dialogScrollbars).toEqual({ gutter: 'stable', width: 'thin' })
  await page.keyboard.press('Escape')
})

test('data table selecciona filas por id y conserva la selección', async ({
  page,
}) => {
  await page.goto('/#ejemplo-data-table')
  const demo = page.locator('#ejemplo-data-table')
  const table = demo.getByRole('table', { name: 'Personas (cliente)' })
  const headerCheckbox = table.getByRole('checkbox', {
    name: 'Seleccionar todas las filas elegibles de esta página',
  })
  await expect(headerCheckbox).toBeVisible()

  await table.getByRole('checkbox', { name: 'Seleccionar Persona 01' }).check()
  await expect(demo.getByText('1 fila seleccionada')).toBeVisible()
  await expect(headerCheckbox).not.toBeChecked()
  expect(
    await headerCheckbox.evaluate(
      (element) => (element as HTMLInputElement).indeterminate,
    ),
  ).toBe(true)

  await headerCheckbox.check()
  await expect(demo.getByText('10 filas seleccionadas')).toBeVisible()
  await demo.getByRole('button', { name: 'Siguiente' }).click()
  await expect(demo.getByText('10 filas seleccionadas')).toBeVisible()

  await table.getByRole('checkbox', { name: 'Seleccionar Persona 11' }).check()
  await expect(demo.getByText('11 filas seleccionadas')).toBeVisible()
  await table
    .getByRole('row', { name: /Persona 11/ })
    .getByRole('button', { name: 'Eliminar' })
    .click()
  await expect(demo.getByText('10 filas seleccionadas')).toBeVisible()

  await demo.getByRole('button', { name: 'Limpiar selección' }).click()
  await expect(demo.getByText(/fila seleccionada/)).toHaveCount(0)
})

test('data table virtualiza 1000 filas, llega por teclado y conserva el estado', async ({
  page,
}) => {
  await page.goto('/#ejemplo-data-table')
  const demo = page.locator('#ejemplo-data-table')
  await demo.getByRole('button', { name: 'Virtualizado', exact: true }).click()
  const table = demo.getByRole('table', { name: 'Personas (virtual)' })
  await expect(table).toBeVisible()
  await demo.getByRole('combobox', { name: 'Filas por página' }).click()
  await page.getByRole('option', { name: '1000', exact: true }).click()
  await expect(demo.getByText('Página 1 de 1')).toBeVisible()
  await expect(demo.getByText('1000 registros')).toBeVisible()

  const scroller = demo.getByRole('region', {
    name: 'Personas (virtual): área desplazable',
  })
  await expect(scroller).toHaveAttribute('tabindex', '0')
  const dataRows = table.locator('tbody tr[data-row-id]')
  const mountedCount = await dataRows.count()
  expect(mountedCount).toBeGreaterThan(0)
  expect(mountedCount).toBeLessThan(1000)

  await table.getByRole('button', { name: 'Nombre' }).click()
  await expect(
    table.getByRole('columnheader', { name: 'Nombre' }),
  ).toHaveAttribute('aria-sort', 'ascending')

  await scroller.focus()
  await page.keyboard.press('End')
  await expect(table.getByRole('row', { name: /Persona 1000/ })).toBeVisible()
  const bottomMountedCount = await dataRows.count()
  expect(bottomMountedCount).toBeLessThan(1000)
  await page.keyboard.press('Home')
  await expect(table.getByRole('row', { name: /Persona 0001/ })).toBeVisible()

  await demo.getByRole('button', { name: 'Mostrar todas las filas' }).click()
  await expect(dataRows).toHaveCount(1000)
  await expect(demo.getByText('Página 1 de 1')).toBeVisible()
  await expect(demo.getByText('1000 registros')).toBeVisible()
  await expect(
    table.getByRole('columnheader', { name: 'Nombre' }),
  ).toHaveAttribute('aria-sort', 'ascending')

  await demo.getByRole('button', { name: 'Volver a la vista virtual' }).click()
  expect(await dataRows.count()).toBeLessThan(1000)
  await expect(
    demo.getByRole('button', { name: 'Mostrar todas las filas' }),
  ).toBeVisible()
})

test('sidebar adapta su navegación al ancho y cierra con Escape', async ({
  page,
}) => {
  await page.goto('/#ejemplo-sidebar')
  const card = page.locator('#ejemplo-sidebar')
  const toggle = card.getByRole('button', { name: 'Menú' })
  const nav = card.getByRole('navigation', {
    name: 'Secciones de la barra de ejemplo',
  })
  const width = page.viewportSize()?.width ?? 1440

  if (width <= 960) {
    await expect(toggle).toBeVisible()
    await expect(nav).not.toBeVisible()
    await toggle.click()
    await expect(nav).toBeVisible()
    await nav.getByRole('link', { name: 'Equipo' }).click()
    await expect(card.getByText('Sección activa: Equipo.')).toBeVisible()
    await expect(nav).not.toBeVisible()

    await toggle.click()
    await expect(nav).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(nav).not.toBeVisible()
    await expect(toggle).toBeFocused()
  } else {
    await expect(toggle).toBeHidden()
    await expect(nav).toBeVisible()
    await nav.getByRole('link', { name: 'Equipo' }).click()
    await expect(card.getByText('Sección activa: Equipo.')).toBeVisible()
  }

  await page.setViewportSize({ height: 800, width: 960 })
  await expect(toggle).toBeVisible()
  await expect(nav).not.toBeVisible()
  await page.setViewportSize({ height: 800, width: 961 })
  await expect(toggle).toBeHidden()
  await expect(nav).toBeVisible()
})

test('dashboard layout contiene el scroll de la tabla sin anidar main', async ({
  page,
}) => {
  await page.goto('/#ejemplo-dashboard-layout')
  const card = page.locator('#ejemplo-dashboard-layout')
  await expect(card.locator('main')).toHaveCount(0)
  const table = card.getByRole('table', { name: 'Personas del panel' })
  await expect(table).toBeVisible()

  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1)

  const width = page.viewportSize()?.width ?? 1440
  if (width <= 480) {
    const scrollable = await table.evaluate((element) => {
      const scroller = element.parentElement
      return scroller ? scroller.scrollWidth > scroller.clientWidth : false
    })
    expect(scrollable).toBe(true)
  }

  if (width <= 960) {
    await card.getByRole('button', { name: 'Menú' }).click()
    await expect(
      card.getByRole('navigation', {
        name: 'Secciones del panel de ejemplo',
      }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(card.getByRole('button', { name: 'Menú' })).toBeFocused()
  }
})

test('auth layout apila introducción y contenido y envía su demo', async ({
  page,
}) => {
  await page.goto('/#ejemplo-auth-layout')
  const card = page.locator('#ejemplo-auth-layout')
  await expect(card.locator('main')).toHaveCount(0)

  const introHeading = card.getByRole('heading', {
    name: 'Un espacio claro para tu equipo',
  })
  const formHeading = card.getByRole('heading', { name: 'Inicia sesión' })
  await expect(introHeading).toBeVisible()
  await expect(formHeading).toBeVisible()
  const introBox = await introHeading.boundingBox()
  const formBox = await formHeading.boundingBox()
  const width = page.viewportSize()?.width ?? 1440
  if (width <= 960) {
    expect(formBox?.y ?? 0).toBeGreaterThan(introBox?.y ?? 0)
  } else {
    expect(formBox?.x ?? 0).toBeGreaterThan(introBox?.x ?? 0)
  }

  await card
    .getByRole('textbox', { name: 'Email de ejemplo' })
    .fill('demo@example.com')
  await card.getByRole('button', { name: 'Entrar de ejemplo' }).click()
  await expect(card.getByText('Formulario de ejemplo enviado.')).toBeVisible()
})

test('el explorador de componentes muestra ficha, instalación y ejemplo', async ({
  page,
}) => {
  await page.goto('/')

  await page.getByRole('link', { name: /Explorar los \d+ componentes/ }).click()
  const section = page.locator('#componentes')
  await expect(section).toBeVisible()

  const header = await page.locator('header').boundingBox()
  const sectionBox = await section.boundingBox()
  expect(sectionBox?.y ?? 0).toBeGreaterThanOrEqual((header?.height ?? 0) - 1)

  await expect(page.locator('#componente-button')).toHaveCount(1)
  await expect(page.locator('#componente-data-table')).toHaveCount(0)

  const width = page.viewportSize()?.width ?? 1440
  const mobilePicker = page.locator('details[data-mobile-picker]')
  if (width < 900) {
    await expect(mobilePicker).not.toHaveAttribute('open', '')
    await mobilePicker.locator('summary').first().click()
    await expect(mobilePicker).toHaveAttribute('open', '')
  }

  await page.getByRole('link', { name: 'DataTable', exact: true }).click()
  await expect(page).toHaveURL(/#componente-data-table$/)
  await expect(page.locator('#componente-data-table h3')).toBeFocused()
  await expect(page.locator('#componente-button')).toHaveCount(0)
  await expect(
    page.getByRole('table', { name: 'Personas de ejemplo' }),
  ).toBeVisible()

  const commands = await page
    .locator('#componente-data-table pre')
    .first()
    .textContent()
  expect(commands).toContain('npx @chelalo/quark-ui@')
  expect(commands).toContain('add data-table')
  await expect(page.locator('#componente-data-table')).toContainText(
    'import { DataTable }',
  )
  await expect(page.locator('#componente-data-table')).toContainText(
    'mode: client, server, cursor',
  )
  await expect(page.locator('#componente-data-table')).toContainText(
    'Configuración',
  )
  await expect(page.locator('#componente-data-table')).toContainText(
    'Dependencias',
  )
  await expect(page.locator('#componente-data-table')).toContainText(
    'Personalización',
  )
  await expect(page.locator('#componente-data-table')).toContainText(
    '@tanstack/react-table',
  )

  if (width < 900) {
    await expect(mobilePicker).not.toHaveAttribute('open', '')
  }

  await page.getByRole('link', { name: 'Ver datos', exact: true }).click()
  await expect(page).toHaveURL(/#ejemplo-data-table$/)
  await expect(page.locator('#ejemplo-data-table h3')).toBeFocused()
  await expect(
    page.getByRole('table', { name: 'Personas (cliente)' }),
  ).toBeVisible()
})

test('las cards de ejemplo alinean su badge con el título', async ({
  page,
}) => {
  await page.goto('/#ejemplos')
  const cards = await page
    .locator('main [id^="ejemplo-"]')
    .evaluateAll((elements) =>
      elements.map((card) => {
        const header = card.firstElementChild?.firstElementChild
        const title = header?.querySelector('h3')
        const hint = header?.querySelector('p')
        const meta = header?.children[1]
        if (!header || !title || !hint || !meta) return null
        const titleRect = title.getBoundingClientRect()
        const hintRect = hint.getBoundingClientRect()
        const metaRect = meta.getBoundingClientRect()
        return {
          badgeBelowHint: metaRect.top >= hintRect.bottom - 0.5,
          hintWidth: hintRect.width,
          metaTopOffset: metaRect.top - titleRect.top,
          overlapsHint: metaRect.bottom > hintRect.top + 0.5,
          title: title.textContent,
        }
      }),
    )
  const present = cards.filter((card) => card !== null)
  expect(present).toHaveLength(documentedComponents.length)
  for (const card of present) {
    expect(card?.badgeBelowHint, card?.title).toBe(false)
    expect(card?.overlapsHint, card?.title).toBe(false)
    expect(
      Math.abs(card?.metaTopOffset ?? 99),
      card?.title,
    ).toBeLessThanOrEqual(4)
    expect(card?.hintWidth ?? 0).toBeGreaterThan(100)
  }
})

test('las fichas muestran comandos de la versión publicada 0.3.1', async ({
  page,
}) => {
  for (const name of [
    'button',
    'data-table',
    'date-picker',
    'date-range-picker',
    'otp-input',
    'file-input',
    'status-indicator',
    'sidebar',
    'dashboard-layout',
  ]) {
    await page.goto(`/#componente-${name}`)
    const ficha = page.locator(`#componente-${name}`)
    await expect(ficha).toBeVisible()
    await expect(ficha).toContainText(`npx @chelalo/quark-ui@0.3.1 add ${name}`)
    await expect(ficha).not.toContainText('Aún no disponible en npm.')
  }

  await page.goto('/#ejemplo-tabs')
  await page.getByRole('tab', { name: 'Código' }).click()
  const codePanel = page.getByRole('tabpanel', { name: 'Código' })
  await expect(codePanel).toContainText('npx @chelalo/quark-ui@0.3.1 add tabs')
  await expect(codePanel).not.toContainText('Aún no disponible en npm.')
})

test('el ejemplo de Button mantiene el mismo tamaño', async ({ page }) => {
  await page.goto('/#componente-button')
  const buttons = page.locator('#componente-button button')
  await expect(buttons).toHaveCount(3)
  const metrics = await buttons.evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element)
      const rect = element.getBoundingClientRect()
      return {
        fontSize: style.fontSize,
        height: rect.height,
        paddingBottom: style.paddingBottom,
        paddingTop: style.paddingTop,
      }
    }),
  )
  const first = metrics[0]
  for (const metric of metrics) {
    expect(metric.fontSize).toBe(first.fontSize)
    expect(metric.paddingTop).toBe(first.paddingTop)
    expect(metric.paddingBottom).toBe(first.paddingBottom)
    expect(Math.abs(metric.height - first.height)).toBeLessThanOrEqual(0.5)
  }
})

test('la galería cubre todos los componentes con ejemplos directos', async ({
  page,
}) => {
  await page.goto('/#componentes')
  const names = await page
    .locator('a[href^="#componente-"]')
    .evaluateAll((links) => {
      const result = new Set<string>()
      for (const link of links) {
        const href = link.getAttribute('href') ?? ''
        const name = href.slice('#componente-'.length)
        if (href.startsWith('#componente-') && !name.startsWith('theme-')) {
          result.add(name)
        }
      }
      return [...result]
    })

  expect([...names].sort()).toEqual(documentedComponents)
  await page.goto('/#ejemplos')
  const galleryExamples = await page.evaluate(() =>
    [...document.querySelectorAll('main [id^="ejemplo-"]')]
      .map((element) => element.id.slice('ejemplo-'.length))
      .sort(),
  )
  expect(galleryExamples).toEqual(documentedComponents)

  await page.goto('/#ejemplo-status-indicator')
  await expect(page.locator('#ejemplo-status-indicator h3')).toBeFocused()
  await expect(page.locator('#ejemplo-status-indicator')).toContainText(
    'Información',
  )
})

test('los enlaces Ver de las fichas abren su ejemplo y sobreviven a recargar', async ({
  page,
}) => {
  for (const name of ['spinner', 'alert', 'avatar']) {
    await page.goto(`/#componente-${name}`)
    await expect(page.locator(`#componente-${name} h3`)).toBeVisible()
    await page.locator(`#componente-${name} a[href="#ejemplo-${name}"]`).click()
    await expect(page).toHaveURL(new RegExp(`#ejemplo-${name}$`))
    const cardHeading = page.locator(`#ejemplo-${name} h3`)
    await expect(cardHeading).toBeVisible()
    await expect(cardHeading).toBeFocused()

    await page.reload()
    await expect(page).toHaveURL(new RegExp(`#ejemplo-${name}$`))
    await expect(cardHeading).toBeVisible()
    await expect(cardHeading).toBeFocused()
  }

  await page.goto('/#ejemplo-no-existe')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Prueba cada componente' }),
  ).toBeFocused()
})

test('el explorador conserva la ficha al saltar y resuelve temas', async ({
  page,
}) => {
  await page.goto('/#componente-select')
  const heading = page.locator('#componente-select h3')
  await expect(heading).toBeFocused()
  await expect(
    page.locator('a[href="#componente-select"][aria-current="true"]'),
  ).not.toHaveCount(0)

  const skipLink = page.getByRole('link', { name: 'Saltar al contenido' })
  await skipLink.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#contenido$/)
  await expect(page.locator('#contenido')).toBeFocused()
  await expect(page.locator('#componente-select')).toBeVisible()

  await page.goto('/#componente-theme-clinical')
  await expect(page.locator('#componente-theme-clinical h3')).toBeFocused()
  await expect(page.locator('#componente-theme-clinical')).toContainText(
    'Tema clínico',
  )

  await page.goto('/#componente-temas')
  await expect(page.locator('#componente-theme-clinical h3')).toBeFocused()
})

test('abre y recarga una ficha desde el hash', async ({ page }) => {
  const expectLanding = async () => {
    await expect(page.locator('#componente-select')).toBeVisible()
    await expect(page.locator('#componente-select h3')).toBeFocused()

    const position = await page.evaluate(() => {
      const heading = document.querySelector('#componente-select h3')
      const header = document.querySelector('header')
      if (!heading || !header) {
        return null
      }
      const headingBox = heading.getBoundingClientRect()
      const headerBox = header.getBoundingClientRect()
      return {
        hash: window.location.hash,
        top: headingBox.top,
        bottom: headingBox.bottom,
        headerBottom: headerBox.bottom,
        viewport: window.innerHeight,
      }
    })

    expect(position).not.toBeNull()
    expect(position?.hash).toBe('#componente-select')
    expect(position?.top ?? 0).toBeGreaterThanOrEqual(
      (position?.headerBottom ?? 0) - 1,
    )
    expect(position?.bottom ?? 0).toBeLessThanOrEqual(
      (position?.viewport ?? 0) + 1,
    )
  }

  await page.goto('/#componente-select')
  await expectLanding()

  await page.reload()
  await expectLanding()
})

test('volver arriba asciende sin cambiar la vista ni el historial', async ({
  page,
}) => {
  await page.goto('/#componente-select')
  await expect(page.locator('#componente-select h3')).toBeFocused()
  const viewHeading = page.getByRole('heading', {
    level: 1,
    name: 'Todos los componentes',
  })
  await page.evaluate(() => {
    const original = window.scrollTo.bind(window)
    const target = window as unknown as { __scrollBehaviors: string[] }
    target.__scrollBehaviors = []
    window.scrollTo = ((...args: Parameters<typeof window.scrollTo>) => {
      const first = args[0] as { behavior?: string } | number | undefined
      if (typeof first === 'object' && first !== null) {
        target.__scrollBehaviors.push(String(first.behavior ?? 'auto'))
      }
      return original(...args)
    }) as typeof window.scrollTo
  })

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const before = await page.evaluate(() => ({
    hash: location.hash,
    history: history.length,
  }))
  await page.getByRole('link', { name: 'Volver arriba' }).click()
  await expect(viewHeading).toBeFocused()
  await expect
    .poll(async () => page.evaluate(() => window.scrollY))
    .toBeLessThanOrEqual(1)
  const after = await page.evaluate(() => ({
    hash: location.hash,
    history: history.length,
  }))
  expect(after).toEqual(before)
  await expect(page.locator('#componente-select')).toBeVisible()
  const behaviors = await page.evaluate(
    () =>
      (window as unknown as { __scrollBehaviors: string[] }).__scrollBehaviors,
  )
  expect(behaviors).toContain('smooth')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.getByRole('link', { name: 'Volver arriba' }).click()
  await expect(viewHeading).toBeFocused()
  const reducedBehaviors = await page.evaluate(
    () =>
      (window as unknown as { __scrollBehaviors: string[] }).__scrollBehaviors,
  )
  expect(reducedBehaviors.at(-1)).toBe('auto')
})

test('la densidad compacta reduce espacio sin cambiar controles', async ({
  page,
}) => {
  await page.goto('/#acciones')
  const section = page.locator('#acciones')
  const control = page.getByRole('button', { name: 'Continuar' })

  const beforeSection = await section.evaluate(
    (element) => getComputedStyle(element).paddingTop,
  )
  const beforeControl = (await control.boundingBox())?.height ?? 0

  await page.getByRole('button', { name: 'Preferencias' }).click()
  const preferences = page.getByRole('dialog', {
    name: 'Preferencias del catálogo',
  })
  await expect(preferences).toBeVisible()
  await preferences.getByRole('button', { name: 'Compacta' }).click()

  const afterSection = await section.evaluate(
    (element) => getComputedStyle(element).paddingTop,
  )
  const afterControl = (await control.boundingBox())?.height ?? 0

  expect(afterSection).not.toBe(beforeSection)
  expect(afterControl).toBe(beforeControl)
  await expect(
    preferences.getByRole('button', { name: 'Compacta' }),
  ).toHaveAttribute('aria-pressed', 'true')
})

test('la portada presenta la propuesta y abre ejemplos', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Componentes que viven en tu proyecto.',
    }),
  ).toBeVisible()
  await expect(page.getByText(/npx @chelalo\/quark-ui/)).toHaveCount(0)

  const brand = page.locator('header a[href="#inicio"]')
  await expect(brand.locator('svg')).toBeVisible()
  await expect(brand).toContainText('quark-ui')
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    'href',
    /quark-mark\.svg$/,
  )

  const primaryLink = page.getByRole('link', {
    name: 'Ver ejemplos',
    exact: true,
  })
  const secondaryLink = page.getByRole('link', {
    name: /Explorar los \d+ componentes/,
  })
  await expect(primaryLink).toBeVisible()
  await expect(secondaryLink).toBeVisible()
  const width = page.viewportSize()?.width ?? 0
  if (width >= 600) {
    const primaryBox = await primaryLink.boundingBox()
    const secondaryBox = await secondaryLink.boundingBox()
    expect(primaryBox).not.toBeNull()
    expect(secondaryBox).not.toBeNull()
    const primaryCenter = (primaryBox?.y ?? 0) + (primaryBox?.height ?? 0) / 2
    const secondaryCenter =
      (secondaryBox?.y ?? 0) + (secondaryBox?.height ?? 0) / 2
    expect(Math.abs(primaryCenter - secondaryCenter)).toBeLessThanOrEqual(1)
  }

  await page.getByLabel('Nombre del proyecto').fill('Atlas')
  const stage = page.getByRole('combobox', { name: 'Etapa' })
  await stage.click()
  await page.getByRole('option', { name: 'Producto' }).click()
  await page.getByRole('button', { name: 'Probar componentes' }).click()
  const homeStatus = page.getByText('Proyecto listo: Atlas · Producto.')
  await expect(homeStatus).toBeVisible()
  const homeStatusSize = await homeStatus.evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).fontSize),
  )
  expect(homeStatusSize).toBeLessThanOrEqual(12.5)

  await primaryLink.click()
  await expect(page).toHaveURL(/#ejemplos$/)
  const examplesHeading = page.getByRole('heading', {
    level: 1,
    name: 'Prueba cada componente',
  })
  await expect(examplesHeading).toBeVisible()
  await expect(examplesHeading).toBeFocused()

  const categories = page.getByRole('navigation', {
    name: 'Categorías de ejemplos',
  })
  await categories.getByRole('link', { name: 'Formularios' }).click()
  await expect(page).toHaveURL(/#formularios$/)
  await expect(
    page.getByRole('heading', { level: 2, name: 'Formularios accesibles' }),
  ).toBeFocused()
})

test('la cabecera separa navegación y preferencias', async ({ page }) => {
  await page.goto('/')
  const width = page.viewportSize()?.width ?? 1440

  if (width < 900) {
    await expect(
      page.getByRole('navigation', { name: 'Navegación principal' }),
    ).toHaveCount(0)
    const menuButton = page.getByRole('button', { name: 'Menú' })
    await expect(menuButton).toBeVisible()
    await menuButton.click()
    const menu = page.getByRole('dialog', {
      name: 'Navegación del catálogo',
    })
    await expect(menu).toBeVisible()
    await menu.getByRole('link', { name: 'Componentes' }).click()
    await expect(page).toHaveURL(/#componentes$/)
    await expect(menu).not.toBeVisible()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Todos los componentes' }),
    ).toBeFocused()

    await menuButton.click()
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).not.toBeVisible()
    await expect(menuButton).toBeFocused()
  } else {
    const nav = page.getByRole('navigation', {
      name: 'Navegación principal',
    })
    await expect(nav).toBeVisible()
    await expect(page.getByRole('button', { name: 'Menú' })).toHaveCount(0)
    await nav.getByRole('link', { name: 'Componentes' }).click()
    await expect(page).toHaveURL(/#componentes$/)
    await expect(
      nav.getByRole('link', { name: 'Componentes' }),
    ).toHaveAttribute('aria-current', 'page')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Todos los componentes' }),
    ).toBeFocused()
  }

  const preferencesButton = page.getByRole('button', {
    name: 'Preferencias',
  })
  await preferencesButton.click()
  const preferences = page.getByRole('dialog', {
    name: 'Preferencias del catálogo',
  })
  await expect(preferences).toBeVisible()
  await preferences.getByRole('button', { name: 'Compacta' }).click()
  await expect(
    preferences.getByRole('button', { name: 'Compacta' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(preferences).not.toBeVisible()
  await expect(preferencesButton).toBeFocused()
})

test('los hashes resuelven su vista y respetan atrás y adelante', async ({
  page,
}) => {
  await page.goto('/#componente-select')
  const componentHeading = page.locator('#componente-select h3')
  await expect(componentHeading).toBeVisible()
  await expect(componentHeading).toBeFocused()

  await page.evaluate(() => {
    window.location.hash = '#instalacion'
  })
  const installHeading = page.getByRole('heading', {
    level: 1,
    name: 'Empieza en tu proyecto',
  })
  await expect(installHeading).toBeVisible()
  await expect(installHeading).toBeFocused()
  await expect(page.getByText('Primeros pasos')).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL(/#componente-select$/)
  await expect(componentHeading).toBeFocused()

  await page.goForward()
  await expect(page).toHaveURL(/#instalacion$/)
  await expect(installHeading).toBeFocused()

  await page.goto('/#personalizacion')
  await expect(installHeading).toBeVisible()
  await expect(page.locator('#personalizacion')).toBeVisible()

  await page.goto('/#formularios')
  await expect(
    page.getByRole('heading', { level: 2, name: 'Formularios accesibles' }),
  ).toBeFocused()

  await page.goto('/#desconocido')
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Componentes que viven en tu proyecto.',
    }),
  ).toBeVisible()
})

test('las cards de ejemplos igualan altura por fila', async ({ page }) => {
  await page.goto('/#ejemplos')

  const rows = await page
    .locator('#formularios > div:last-child > *')
    .evaluateAll((cards) => {
      const groups = new Map<number, number[]>()
      for (const card of cards) {
        const rect = card.getBoundingClientRect()
        const top = Math.round(rect.top + window.scrollY)
        groups.set(top, [...(groups.get(top) ?? []), rect.height])
      }
      return [...groups.values()].map((heights) => ({
        count: heights.length,
        spread: Math.max(...heights) - Math.min(...heights),
      }))
    })

  expect(rows.length).toBeGreaterThan(0)
  for (const row of rows) {
    expect(row.spread).toBeLessThanOrEqual(1)
  }
  const width = page.viewportSize()?.width ?? 0
  if (width >= 1000) {
    expect(rows.some((row) => row.count > 1)).toBe(true)
  }
})

test('los controles comparten altura y los paneles caben', async ({ page }) => {
  await page.goto('/#ejemplos')

  const status = page.getByRole('combobox', { name: 'Estado' })
  const multiTrigger = page.getByRole('button', { name: /^Habilidades:/ })
  const multiControl = multiTrigger.locator('..')
  const multiRoot = multiControl.locator('..')
  const autocomplete = page.getByRole('combobox', {
    name: 'Destino de ejemplo',
  })

  const statusBox = await status.boundingBox()
  const multiBox = await multiControl.boundingBox()
  const autocompleteBox = await autocomplete.boundingBox()
  expect(statusBox).not.toBeNull()
  expect(multiBox).not.toBeNull()
  expect(autocompleteBox).not.toBeNull()
  expect(
    Math.abs((multiBox?.height ?? 0) - (statusBox?.height ?? 0)),
  ).toBeLessThanOrEqual(1)
  expect(
    Math.abs((autocompleteBox?.height ?? 0) - (statusBox?.height ?? 0)),
  ).toBeLessThanOrEqual(1)

  const rootWidths = await multiRoot.evaluate((element) => ({
    parent: element.parentElement?.getBoundingClientRect().width ?? 0,
    root: element.getBoundingClientRect().width,
  }))
  expect(rootWidths.root).toBeGreaterThan(0)
  expect(Math.abs(rootWidths.root - rootWidths.parent)).toBeLessThanOrEqual(1)

  const autocompleteWidths = await autocomplete.evaluate((element) => {
    const root = element.parentElement
    const container = root?.parentElement
    return {
      container: container?.getBoundingClientRect().width ?? 0,
      root: root?.getBoundingClientRect().width ?? 0,
    }
  })
  expect(autocompleteWidths.root).toBeGreaterThan(0)
  expect(
    Math.abs(autocompleteWidths.root - autocompleteWidths.container),
  ).toBeLessThanOrEqual(1)

  await page.getByRole('button', { name: 'Quitar Diseño' }).click()
  await page.getByRole('button', { name: 'Quitar Frontend' }).click()
  const emptyBox = await multiControl.boundingBox()
  expect(
    Math.abs((emptyBox?.height ?? 0) - (statusBox?.height ?? 0)),
  ).toBeLessThanOrEqual(1)

  await autocomplete.fill('med')
  const listbox = page.getByRole('listbox', { name: 'Destino de ejemplo' })
  await expect(listbox).toBeVisible()
  const panel = listbox.locator('..')
  const panelBox = await panel.boundingBox()
  const viewport = page.viewportSize()
  expect(panelBox).not.toBeNull()
  expect(panelBox?.x ?? 0).toBeGreaterThanOrEqual(-1)
  expect((panelBox?.x ?? 0) + (panelBox?.width ?? 0)).toBeLessThanOrEqual(
    (viewport?.width ?? 0) + 1,
  )
  expect(
    Math.abs((panelBox?.width ?? 0) - (autocompleteBox?.width ?? 0)),
  ).toBeLessThanOrEqual(2)

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
})

test('el switch sin descripción centra su track', async ({ page }) => {
  await page.goto('/#ejemplos')

  const disabled = page.getByRole('switch', {
    name: 'Avisos deshabilitados',
  })
  const centered = await disabled.evaluate((input) => {
    const label = input.closest('label')
    const track = label?.children[1] as HTMLElement | undefined
    const text = label?.children[2] as HTMLElement | undefined
    const first = text?.querySelector('span') ?? text
    if (!track || !first) return null
    const trackRect = track.getBoundingClientRect()
    const textRect = first.getBoundingClientRect()
    return {
      trackCenter: trackRect.top + trackRect.height / 2,
      textCenter: textRect.top + textRect.height / 2,
    }
  })
  expect(centered).not.toBeNull()
  expect(
    Math.abs((centered?.trackCenter ?? 0) - (centered?.textCenter ?? 0)),
  ).toBeLessThanOrEqual(1)

  const described = page.getByRole('switch', { name: 'Resumen semanal' })
  const aligned = await described.evaluate((input) => {
    const label = input.closest('label')
    const track = label?.children[1] as HTMLElement | undefined
    const text = label?.children[2] as HTMLElement | undefined
    const first = text?.querySelector('span') ?? text
    if (!track || !first) return null
    return {
      labelTop: first.getBoundingClientRect().top,
      trackTop: track.getBoundingClientRect().top,
    }
  })
  expect(aligned).not.toBeNull()
  expect(
    Math.abs((aligned?.labelTop ?? 0) - (aligned?.trackTop ?? 0)),
  ).toBeLessThanOrEqual(3)
})

test('date picker, autocomplete, action menu y popover separan su contenido', async ({
  page,
}) => {
  await page.goto('/#ejemplos')

  const metricsOf = async (
    control: ReturnType<typeof page.locator>,
    status: ReturnType<typeof page.locator>,
  ) => {
    const controlBox = await control.boundingBox()
    const statusBox = await status.boundingBox()
    expect(controlBox).not.toBeNull()
    expect(statusBox).not.toBeNull()
    const fontSize = await status.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).fontSize),
    )
    return {
      fontSize,
      gap:
        (statusBox?.y ?? 0) -
        ((controlBox?.y ?? 0) + (controlBox?.height ?? 0)),
    }
  }

  const dateMetrics = await metricsOf(
    page.getByRole('button', { name: /^Fecha de entrega:/ }),
    page.getByText('Sin fecha elegida.', { exact: true }),
  )
  expect(dateMetrics.gap).toBeGreaterThanOrEqual(7.5)
  expect(dateMetrics.fontSize).toBeLessThanOrEqual(12.5)

  const autocompleteMetrics = await metricsOf(
    page.getByRole('combobox', { name: 'Destino de ejemplo' }),
    page.getByText('Sin ciudad elegida.', { exact: true }),
  )
  expect(autocompleteMetrics.gap).toBeGreaterThanOrEqual(7.5)
  expect(autocompleteMetrics.fontSize).toBeLessThanOrEqual(12.5)

  const actionMetrics = await metricsOf(
    page.getByRole('button', { name: 'Acciones del proyecto' }),
    page.getByText('Sin acción elegida.', { exact: true }),
  )
  expect(actionMetrics.gap).toBeGreaterThanOrEqual(7.5)
  expect(actionMetrics.fontSize).toBeLessThanOrEqual(12.5)

  const popoverText = page.getByText(
    /El contenido se monta en el host de overlays/,
  )
  const popoverButton = page.getByRole('button', { name: 'Abrir popover' })
  const popoverTextBox = await popoverText.boundingBox()
  const popoverButtonBox = await popoverButton.boundingBox()
  expect(popoverTextBox).not.toBeNull()
  expect(popoverButtonBox).not.toBeNull()
  expect(
    (popoverButtonBox?.y ?? 0) -
      ((popoverTextBox?.y ?? 0) + (popoverTextBox?.height ?? 0)),
  ).toBeGreaterThanOrEqual(11)
})

test('cada marca monta su lista en un portal propio', async ({ page }) => {
  await page.goto('/#personalizacion')

  const readScope = async (brand: 'clinical' | 'editorial', title: string) => {
    const scope = page.locator(`#personalizacion [data-brand="${brand}"]`)
    const trigger = scope.getByRole('combobox', {
      name: `Proyecto en ${title}`,
    })
    await trigger.click()
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()

    const state = await listbox.evaluate((element) => {
      const host = element.closest('[data-portal-brand]')
      const scopeElement = element.closest('[data-brand]')
      const box = element.getBoundingClientRect()
      return {
        brand: scopeElement?.getAttribute('data-brand') ?? null,
        host: host?.getAttribute('data-portal-brand') ?? null,
        inViewport:
          box.top >= 0 &&
          box.left >= 0 &&
          box.bottom <= window.innerHeight &&
          box.right <= window.innerWidth,
        primary: getComputedStyle(element)
          .getPropertyValue('--color-primary')
          .trim(),
        withinHost: host?.contains(element) ?? false,
      }
    })

    await page.keyboard.press('Escape')
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await expect(trigger).toBeFocused()
    return state
  }

  const clinical = await readScope('clinical', 'Clínica')
  const editorial = await readScope('editorial', 'Editorial')

  expect(clinical).toMatchObject({
    brand: 'clinical',
    host: 'clinical',
    inViewport: true,
    withinHost: true,
  })
  expect(editorial).toMatchObject({
    brand: 'editorial',
    host: 'editorial',
    inViewport: true,
    withinHost: true,
  })
  expect(clinical.primary).not.toBe('')
  expect(clinical.primary).not.toBe(editorial.primary)
})

test('no desborda horizontalmente y mantiene el foco visible', async ({
  page,
}) => {
  await page.goto('/')

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)

  await page.keyboard.press('Tab')
  const skipLink = page.getByRole('link', { name: 'Saltar al contenido' })
  await expect(skipLink).toBeFocused()
  await expect(skipLink).toBeVisible()
})

test('multi select cierra el portal y continúa el orden de tabulación', async ({
  page,
}) => {
  await page.goto('/#ejemplos')

  await page.getByRole('button', { name: /^Habilidades:/ }).click()
  const search = page.getByRole('searchbox', { name: 'Buscar opciones' })
  await expect(search).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('listbox', { name: 'Habilidades' }),
  ).not.toBeVisible()
  await expect(
    page.getByRole('combobox', { name: 'Destino de ejemplo' }),
  ).toBeFocused()
})

test('select dentro de un diálogo mantiene el foco dentro del modal', async ({
  page,
}) => {
  await page.goto('/#ejemplos')

  await page.getByRole('button', { name: 'Abrir diálogo' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox', { name: 'Proyecto' }).click()
  await expect(
    page.getByRole('searchbox', { name: 'Buscar opciones' }),
  ).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('listbox', { name: 'Proyecto' }),
  ).not.toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused()
})
