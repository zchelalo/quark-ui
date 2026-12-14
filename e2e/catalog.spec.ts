import { expect, test } from '@playwright/test'

test('cambia tema, marca y envía el formulario', async ({ page }, testInfo) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Componentes que viven en tu proyecto.',
    }),
  ).toBeVisible()

  const html = page.locator('html')
  const primaryButton = page.getByRole('button', { name: 'Continuar' })

  await page.getByRole('button', { exact: true, name: 'Claro' }).click()
  await expect(html).toHaveAttribute('data-theme', 'light')
  await page.waitForTimeout(250)
  const lightButton = await primaryButton.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  )

  await page.getByRole('button', { exact: true, name: 'Oscuro' }).click()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.waitForTimeout(250)
  const darkButton = await primaryButton.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  )
  expect(darkButton).not.toBe(lightButton)

  await page.getByRole('button', { exact: true, name: 'Editorial' }).click()
  await expect(html).toHaveAttribute('data-brand', 'editorial')
  await page.waitForTimeout(250)
  const editorialButton = await primaryButton.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  )
  expect(editorialButton).not.toBe(darkButton)

  await page.getByRole('button', { exact: true, name: 'Clínica' }).click()
  await expect(html).toHaveAttribute('data-brand', 'clinical')
  await page.getByRole('button', { exact: true, name: 'Base' }).click()
  await expect(html).not.toHaveAttribute('data-brand', /.*/)
  await page.getByRole('button', { exact: true, name: 'Claro' }).click()
  await page.waitForTimeout(250)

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

  await page.getByRole('button', { name: 'Mostrar contraseña' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await expect(password).toHaveValue('secreto123')
  await page.getByRole('button', { name: 'Ocultar contraseña' }).click()
  await expect(password).toHaveAttribute('type', 'password')

  await testInfo.attach('catalog', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  })
})

test('radio group selecciona con puntero y teclado', async ({ page }) => {
  await page.goto('/')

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
  await page.goto('/')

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
  await page.goto('/')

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
  await page.goto('/')

  await page.getByRole('button', { name: 'Mostrar notificación' }).click()
  const toast = page
    .getByRole('status')
    .filter({ hasText: 'Los cambios del perfil se guardaron.' })
  await expect(toast).toBeVisible()
  await expect(toast.getByRole('button', { name: 'Deshacer' })).toBeVisible()

  await toast.getByRole('button', { name: 'Cerrar notificación' }).click()
  await expect(toast).not.toBeVisible()
})

test('avatar muestra iniciales, tamaños y forma', async ({ page }) => {
  await page.goto('/')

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
  await page.goto('/')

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

test('multi select filtra, selecciona y quita etiquetas', async ({ page }) => {
  await page.goto('/')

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
  await page.goto('/')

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
  await page.goto('/')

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

test('react hook form muestra errores y envía valores', async ({ page }) => {
  await page.goto('/')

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
  await page.goto('/')

  const scaled = page.getByRole('button', { name: 'Hover con escala' })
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
  await page.goto('/')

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
  await page.getByRole('button', { name: 'Reintentar' }).click()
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
  await page.goto('/')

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
  await page.goto('/')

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
  await page.goto('/')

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
  await page.goto('/')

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
  await page.goto('/')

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

  await page
    .getByRole('textbox', { name: 'Filtrar personas' })
    .fill('Persona 20')
  expect(await table.getByRole('row').count()).toBe(2)
  await page.getByRole('textbox', { name: 'Filtrar personas' }).fill('')

  await page.getByRole('button', { name: 'Servidor', exact: true }).click()
  const serverTable = page.getByRole('table', { name: 'Personas (servidor)' })
  await expect(page.getByText('Página 1 de 5')).toBeVisible()
  expect(await serverTable.getByRole('row').count()).toBe(11)
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await expect(page.getByText('Página 2 de 5')).toBeVisible()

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

test('el índice de componentes enlaza fichas y demos reales', async ({
  page,
}) => {
  await page.goto('/')

  await page
    .getByRole('link', { name: /Ver los \d+ componentes y sus comandos/ })
    .click()
  const section = page.locator('#componentes')
  await expect(section).toBeVisible()

  const header = await page.locator('header').boundingBox()
  const sectionBox = await section.boundingBox()
  expect(sectionBox?.y ?? 0).toBeGreaterThanOrEqual((header?.height ?? 0) - 1)

  await expect(page.locator('#componente-button')).toHaveCount(1)
  await expect(page.locator('#componente-data-table')).toHaveCount(1)
  await expect(page.locator('#componente-temas')).toHaveCount(1)

  const commands = await page
    .locator('#componente-button pre')
    .first()
    .textContent()
  expect(commands).toContain('npx @chelalo/quark-ui@')
  expect(commands).toContain('add button')

  const demoLinks = page.locator('#componentes a[href^="#"]')
  const count = await demoLinks.count()
  expect(count).toBeGreaterThan(0)
  for (let index = 0; index < count; index += 1) {
    const href = await demoLinks.nth(index).getAttribute('href')
    expect(href).not.toBeNull()
    await expect(page.locator(href as string)).toHaveCount(1)
  }

  const summary = page.locator('#componente-button summary')
  await summary.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#componente-button details')).toHaveAttribute(
    'open',
    '',
  )
  await page.keyboard.press('Enter')
  await expect(page.locator('#componente-button details')).not.toHaveAttribute(
    'open',
    '',
  )
})

test('abre y recarga una ficha desde el hash', async ({ page }) => {
  const expectLanding = async () => {
    await expect(page.locator('#componente-select')).toBeVisible()
    await expect(page.locator('#componente-select h4')).toBeFocused()

    const position = await page.evaluate(() => {
      const heading = document.querySelector('#componente-select h4')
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

test('la densidad compacta reduce espacio sin cambiar controles', async ({
  page,
}) => {
  await page.goto('/')
  const section = page.locator('#acciones')
  const control = page.getByRole('button', { name: 'Continuar' })

  const beforeSection = await section.evaluate(
    (element) => getComputedStyle(element).paddingTop,
  )
  const beforeControl = (await control.boundingBox())?.height ?? 0

  await page.getByRole('button', { name: 'Compacta' }).click()

  const afterSection = await section.evaluate(
    (element) => getComputedStyle(element).paddingTop,
  )
  const afterControl = (await control.boundingBox())?.height ?? 0

  expect(afterSection).not.toBe(beforeSection)
  expect(afterControl).toBe(beforeControl)
  await expect(page.getByRole('button', { name: 'Compacta' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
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
