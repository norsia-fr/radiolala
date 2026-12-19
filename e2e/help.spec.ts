import { expect, test } from '@playwright/test'

test('aide : rubriques, liens, diagnostic copié', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('button', { name: 'Aide', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Aide' })
  await expect(dialog.locator('summary')).toHaveText([
    'Premiers pas',
    'Vos radios',
    'Apparence',
    'Vos données',
    'Questions fréquentes',
    'Infos techniques',
  ])
  await dialog.locator('summary', { hasText: 'Premiers pas' }).click()
  await expect(dialog.getByRole('heading', { name: 'Écouter une radio' })).toBeVisible()

  await dialog.locator('summary', { hasText: 'Infos techniques' }).click()
  await expect(dialog.getByRole('link', { name: 'Signaler un problème' })).toHaveAttribute(
    'href',
    'https://github.com/norsia-fr/radiolala/issues/new',
  )
  const report = dialog.getByLabel('Diagnostic')
  await expect(report).toContainText('Version')
  await expect(report).not.toContainText('Liste initiale')
  await dialog.getByRole('button', { name: 'Copier le diagnostic' }).click()
  await expect(page.getByText(/^Diagnostic copié/)).toBeVisible()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toMatch(/^Diagnostic Radiolala\nVersion : 3\.0\.0/)

  const fonts = await page.request.get('licences/polices/LISEZMOI.md')
  expect(fonts.ok()).toBe(true)
})
