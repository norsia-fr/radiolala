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

test('nettoyer : vider et revenir à la liste initiale (annulables), tout effacer, vider le cache', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('autre-appli:prefs', 'à garder')
  })
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Données' }).click()
  const section = page.getByRole('region', { name: 'Données' })
  await section.locator('summary', { hasText: 'Nettoyer' }).click()
  const rows = page.locator('.library .row')
  const count = await rows.count()
  expect(count).toBeGreaterThan(3)
  await expect(section.getByRole('button', { name: 'Revenir à la liste initiale' })).toHaveCount(0)

  await section.getByRole('button', { name: /^Vider « / }).click()
  await page.getByRole('button', { name: 'Vider', exact: true }).click()
  await expect(page.locator('.empty-playlist')).toBeVisible()
  await expect(section.getByRole('button', { name: /^Vider « / })).toHaveCount(0)
  await expect(section.getByRole('button', { name: 'Revenir à la liste initiale' })).toBeVisible()
  await page.getByRole('button', { name: 'Annuler', exact: true }).click()
  await expect(rows).toHaveCount(count)

  await section.getByRole('button', { name: /^Vider « / }).click()
  await page.getByRole('button', { name: 'Vider', exact: true }).click()
  await section.getByRole('button', { name: 'Revenir à la liste initiale' }).click()
  await page.getByRole('button', { name: 'Remplacer', exact: true }).click()
  await expect(rows).toHaveCount(count)
  await expect(section.getByRole('button', { name: 'Revenir à la liste initiale' })).toHaveCount(0)

  await page.getByRole('tab', { name: 'Playlists' }).click()
  await page.getByRole('button', { name: 'Nouvelle playlist' }).click()
  await page.getByLabel('Nom de la nouvelle playlist').fill('À effacer')
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  await page.getByRole('button', { name: 'Afficher' }).click()
  await expect(page.locator('.empty-playlist')).toBeVisible()
  await page.waitForTimeout(600)
  await page.getByRole('tab', { name: 'Données' }).click()
  await section.locator('summary', { hasText: 'Nettoyer' }).click()
  await section.getByRole('button', { name: 'Tout effacer' }).click()
  const cleared = page.waitForEvent('load')
  await page.getByRole('dialog').getByRole('button', { name: 'Tout effacer' }).click()
  await cleared
  await expect(rows).toHaveCount(count)
  await expect(page.locator('.empty-playlist')).toHaveCount(0)
  const keys = await page.evaluate(() => Object.keys(localStorage))
  expect(keys).toContain('autre-appli:prefs')
  expect(keys.filter((k) => k.startsWith('radiolala:') && k.includes('library'))).toEqual([])

  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.evaluate(async () => {
    await caches.open('autre-appli')
  })
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Données' }).click()
  await section.locator('summary', { hasText: 'Nettoyer' }).click()
  await section.getByRole('button', { name: 'Vider le cache de l’application' }).click()
  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Vider et recharger', exact: true }).click()
  await reloaded
  await expect(rows).toHaveCount(count)
  expect(await page.evaluate(() => caches.keys())).toContain('autre-appli')
})
