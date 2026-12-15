import { expect, test } from '@playwright/test'

test('diálogo enfoca el editor y reabre durante la salida', async ({
  page,
}) => {
  await page.goto('/e2e/keyboard-fixture.html')

  const opener = page.getByRole('button', { name: 'Abrir diálogo de prueba' })
  await opener.click()
  const dialog = page.getByRole('dialog', { name: 'Diálogo de prueba' })
  const editor = page.locator('#dialog-editor')
  await expect(dialog).toBeVisible()
  await expect(editor).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveAttribute('data-state', 'closed')
  await expect(dialog).toBeVisible()
  await opener.evaluate((element) => (element as HTMLButtonElement).click())
  await expect(dialog).toHaveAttribute('data-state', 'open')
  await expect(editor).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .toBe('')
})

test('diálogo respeta tabIndex positivo y envuelve ambos extremos', async ({
  page,
}) => {
  await page.goto('/e2e/keyboard-fixture.html')
  await page.getByRole('button', { name: 'Abrir diálogo de prueba' }).click()
  const dialog = page.getByRole('dialog', { name: 'Diálogo de prueba' })
  await expect(page.locator('#dialog-editor')).toBeFocused()

  await page.keyboard.press('Shift+Tab')
  await expect(dialog.getByRole('button', { name: 'Cerrar' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(
    dialog.getByRole('button', { name: 'Atajo positivo' }),
  ).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(
    dialog.getByRole('button', { name: 'Guardar prueba' }),
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    dialog.getByRole('button', { name: 'Atajo positivo' }),
  ).toBeFocused()
})

test('diálogo usa el marcador cuando initialFocusRef está deshabilitado', async ({
  page,
}) => {
  await page.goto('/e2e/keyboard-fixture.html')
  await page.getByRole('button', { name: 'Abrir diálogo con marcador' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Diálogo con marcador' }),
  ).toBeVisible()
  await expect(page.locator('#fallback-editor')).toBeFocused()
})

test('autocomplete conserva foco al reintentar y luego responde al teclado', async ({
  page,
}) => {
  await page.goto('/e2e/keyboard-fixture.html')
  const input = page.getByRole('combobox', { name: 'Ciudad de prueba' })
  await input.click()
  await page.keyboard.press('Tab')
  const retry = page.getByRole('button', { name: 'Reintentar' })
  await expect(retry).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(input).toBeFocused()
  await expect(page.getByText('Cargando resultados…')).toBeVisible()
  await expect(page.getByRole('option', { name: 'Ada Lovelace' })).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(input).toHaveValue('Ada Lovelace')
})

test('select en un diálogo no modal no atrapa el foco', async ({ page }) => {
  await page.goto('/e2e/keyboard-fixture.html')
  await page.getByRole('combobox', { name: 'Proyecto no modal' }).click()
  await expect(
    page.getByRole('searchbox', { name: 'Buscar opciones' }),
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', { name: 'Después del diálogo no modal' }),
  ).toBeFocused()
})

test('multiselect respeta el editor intermedio en ambos sentidos', async ({
  page,
}) => {
  await page.goto('/e2e/keyboard-fixture.html')
  const trigger = page.getByRole('button', {
    name: /^Habilidades de prueba:/,
  })
  await trigger.click()
  const search = page.getByRole('searchbox', { name: 'Buscar opciones' })
  await expect(search).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('#between-editor')).toBeFocused()

  await trigger.click()
  await expect(search).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Antes' })).toBeFocused()
})

test('diálogo ignora details cerrado al envolver el foco', async ({ page }) => {
  await page.goto('/e2e/keyboard-fixture.html')
  await page.getByRole('button', { name: 'Abrir diálogo con detalles' }).click()
  const dialog = page.getByRole('dialog', { name: 'Diálogo con detalles' })
  const close = dialog.getByRole('button', { name: 'Cerrar' })
  const summary = dialog.locator('summary')
  await expect(close).toBeFocused()

  await page.keyboard.press('Shift+Tab')
  await expect(summary).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog.locator('details')).toHaveJSProperty('open', true)

  await page.keyboard.press('Shift+Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(
    dialog.getByRole('button', { name: 'Campo avanzado' }),
  ).toBeFocused()
})

test('diálogo enfoca un details cerrado como initialFocusRef', async ({
  page,
}) => {
  await page.goto('/e2e/keyboard-fixture.html')
  await page
    .getByRole('button', { name: 'Abrir diálogo con foco en details' })
    .click()
  const dialog = page.getByRole('dialog', {
    name: 'Diálogo con foco en details',
  })
  const details = dialog.locator('details')
  await expect(details).toBeFocused()
  await expect(details).toHaveAttribute('tabindex', '-1')
})

test('tabs omite pestañas deshabilitadas por un fieldset', async ({ page }) => {
  await page.goto('/e2e/keyboard-fixture.html')
  const section = page.locator('#fieldset-tabs')
  const one = section.getByRole('tab', { name: 'Uno' })
  const two = section.getByRole('tab', { name: 'Dos' })
  const three = section.getByRole('tab', { name: 'Tres' })
  await expect(one).toHaveAttribute('tabindex', '-1')
  await expect(two).toHaveAttribute('tabindex', '0')

  await two.focus()
  await page.keyboard.press('Home')
  await expect(two).toBeFocused()
  await expect(two).toHaveAttribute('aria-selected', 'true')

  await page.keyboard.press('End')
  await expect(three).toBeFocused()
  await expect(three).toHaveAttribute('aria-selected', 'true')

  await page.keyboard.press('ArrowLeft')
  await expect(two).toBeFocused()
  await expect(one).toHaveAttribute('aria-selected', 'false')
})
