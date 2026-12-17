import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('exporter, réimporter (aperçu, choix, annuler), refuser un fichier incompatible', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Données' }).click()
  const section = page.getByRole('region', { name: 'Données' })

  await expect(section.getByText('Palettes personnelles')).toHaveCount(0)
  const appearanceSwitch = section.getByRole('switch', { name: /Apparence actuelle/ })
  await expect(appearanceSwitch).toBeChecked()
  const playlistSwitches = section.getByRole('group', { name: 'Playlists' }).getByRole('switch')
  await playlistSwitches.first().uncheck()
  await appearanceSwitch.uncheck()
  await expect(section.getByText('Choisissez au moins un élément.')).toBeVisible()
  await expect(section.getByRole('button', { name: 'Enregistrer le fichier' })).toHaveCount(0)
  await playlistSwitches.first().check()
  await appearanceSwitch.check()

  const downloading = page.waitForEvent('download')
  await section.getByRole('button', { name: 'Enregistrer le fichier' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/^radiolala-\d{4}-\d{2}-\d{2}\.json$/)
  const path = await download.path()
  const content = JSON.parse(await readFile(path, 'utf8')) as Record<string, unknown>
  expect(content).toMatchObject({ app: 'radiolala', format: 3 })
  expect(Object.keys(content)).toContain('appearance')

  await page.getByRole('tab', { name: 'Playlists' }).click()
  const before = await page.getByRole('region', { name: 'Playlists' }).locator('li').count()
  await page.getByRole('tab', { name: 'Données' }).click()

  await section.getByLabel('Fichier à importer').setInputFiles(path)
  await expect(section.locator('p', { hasText: 'Fichier du' })).toBeVisible()
  await section.getByRole('switch', { name: /remplace couleurs et style/ }).uncheck()
  await section.getByRole('button', { name: 'Importer', exact: true }).click()
  await expect(page.getByText('Importé : 1 playlist.')).toBeVisible()
  await expect(section.getByRole('button', { name: 'Choisir un fichier…' })).toBeVisible()

  await page.getByRole('tab', { name: 'Playlists' }).click()
  const playlists = page.getByRole('region', { name: 'Playlists' }).locator('li')
  await expect(playlists).toHaveCount(before + 1)
  await expect(playlists.last()).toContainText('(2)')
  await page.getByRole('button', { name: 'Annuler', exact: true }).click()
  await expect(playlists).toHaveCount(before)

  await page.getByRole('tab', { name: 'Données' }).click()
  await section.getByLabel('Fichier à importer').setInputFiles({
    name: 'autre.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ playlists: [], theme: {} })),
  })
  await expect(page.getByText(/^Fichier incompatible/)).toBeVisible()
  await expect(section.getByRole('button', { name: 'Choisir un fichier…' })).toBeVisible()
})
