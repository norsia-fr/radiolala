import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

/** ouvre une partie de l'onglet Données (sans la refermer si elle est déjà ouverte) */
async function choose(page: Page, name: string) {
  const button = page
    .getByRole('group', { name: 'Que faire ?' })
    .getByRole('button', { name, exact: true })
  if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click()
}

test('exporter, réimporter (aperçu, choix, annuler), refuser un fichier incompatible', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Données' }).click()
  const section = page.getByRole('region', { name: 'Données' })
  await expect(section.getByRole('switch')).toHaveCount(0)
  await choose(page, 'Exporter')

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
  await choose(page, 'Importer')

  await section.getByLabel('Fichier à importer').setInputFiles(path)
  await expect(section.locator('p', { hasText: 'Fichier du' })).toBeVisible()
  await section.getByRole('switch', { name: /remplace couleurs et style/ }).uncheck()
  await section.locator('.preview').getByRole('button', { name: 'Importer', exact: true }).click()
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

test('nettoyer : doublons, volumes, modifications, réglages par défaut', async ({ page }) => {
  const playlistId = randomUUID()
  const radio = (name: string, url: string, extra = {}) => ({
    kind: 'radio',
    id: randomUUID(),
    name,
    streamUrl: `https://flux.exemple.test/${url}.mp3`,
    tags: [],
    languages: [],
    color: '#0d6efd',
    ...extra,
  })
  const library = {
    version: 1,
    data: {
      playlists: [
        {
          id: playlistId,
          name: 'Tests',
          createdAt: 0,
          items: [radio('Une', 'a'), radio('Deux', 'b', { volume: 0.4 }), radio('Une bis', 'a')],
        },
      ],
      activePlaylistId: playlistId,
    },
  }
  await page.addInitScript((value) => {
    if (!localStorage.getItem('radiolala:library')) localStorage.setItem('radiolala:library', value)
  }, JSON.stringify(library))
  await page.goto('/')
  const rows = page.locator('.library .row')
  await expect(rows).toHaveCount(3)
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Données' }).click()
  const section = page.getByRole('region', { name: 'Données' })
  const cleanup = () => choose(page, 'Nettoyage')
  await cleanup()
  const forgetChanges = section.getByRole('button', { name: 'Oublier les modifications' })
  const defaults = section.getByRole('button', { name: 'Réglages par défaut' })
  await expect(forgetChanges).toHaveCount(0)
  await expect(defaults).toHaveCount(0)

  await expect(section.getByText(/1 radio en double dans « Tests »/)).toBeVisible()
  await section.getByRole('button', { name: 'Retirer les doublons' }).click()
  await page.getByRole('button', { name: 'Retirer', exact: true }).click()
  await expect(rows).toHaveCount(2)
  await expect(section.getByRole('button', { name: 'Retirer les doublons' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Annuler', exact: true }).click()
  await expect(rows).toHaveCount(3)
  await forgetChanges.click()
  await expect(page.getByRole('button', { name: 'Annuler', exact: true })).toHaveCount(0)
  await expect(forgetChanges).toHaveCount(0)

  await expect(section.getByText(/Une radio a un volume mémorisé/)).toBeVisible()
  await section.getByRole('button', { name: 'Oublier les volumes' }).click()
  await page.getByRole('button', { name: 'Oublier', exact: true }).click()
  await expect(section.getByRole('button', { name: 'Oublier les volumes' })).toHaveCount(0)
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('radiolala:library') ?? ''))
    .not.toContain('"volume"')

  await page.getByRole('tab', { name: 'Apparence' }).click()
  await page.getByRole('button', { name: 'Affichage', exact: true }).click()
  await page.getByRole('switch', { name: /Masquer la liste/ }).check()
  await expect(page.getByRole('region', { name: 'Liste des radios' })).toHaveCount(0)
  await page.getByRole('tab', { name: 'Données' }).click()
  await cleanup()
  await defaults.click()
  await page.getByRole('button', { name: 'Remettre par défaut', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Liste des radios' })).toBeVisible()
  await expect(defaults).toHaveCount(0)
})

test('nettoyer : tout effacer, vider le cache', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('autre-appli:prefs', 'à garder')
  })
  const rows = page.locator('.library .row')
  const count = await rows.count()
  expect(count).toBeGreaterThan(3)
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  const section = page.getByRole('region', { name: 'Données' })

  await page.getByRole('tab', { name: 'Playlists' }).click()
  await page.getByRole('button', { name: 'Nouvelle playlist' }).click()
  await page.getByLabel('Nom de la nouvelle playlist').fill('À effacer')
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  await page.getByRole('button', { name: 'Afficher' }).click()
  await expect(page.locator('.empty-playlist')).toBeVisible()
  await page.waitForTimeout(600)
  await page.getByRole('tab', { name: 'Données' }).click()
  await choose(page, 'Nettoyage')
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
  await choose(page, 'Nettoyage')
  await section.getByRole('button', { name: 'Vider le cache de l’application' }).click()
  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Vider et recharger', exact: true }).click()
  await reloaded
  await expect(rows).toHaveCount(count)
  expect(await page.evaluate(() => caches.keys())).toContain('autre-appli')
})
