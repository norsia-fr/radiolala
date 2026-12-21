import { randomUUID } from 'node:crypto'
import { expect, test, type Locator, type Page } from '@playwright/test'

const radio = (name: string, extra: Record<string, unknown> = {}) => ({
  kind: 'radio',
  id: randomUUID(),
  name,
  streamUrl: `https://flux.exemple.test/${encodeURIComponent(name)}.mp3`,
  tags: [],
  languages: [],
  color: '#0d6efd',
  ...extra,
})

async function setup(page: Page) {
  const playlistId = randomUUID()
  const items = [
    radio('Alpha'),
    {
      kind: 'folder',
      id: randomUUID(),
      name: 'Dossier',
      color: '#198754',
      radios: [radio('Bravo')],
    },
    radio('Charlie'),
    radio('Delta'),
  ]
  const library = {
    version: 1,
    data: {
      playlists: [{ id: playlistId, name: 'Tests', createdAt: 0, items }],
      activePlaylistId: playlistId,
    },
  }
  await page.addInitScript((value) => {
    if (!localStorage.getItem('radiolala:library')) localStorage.setItem('radiolala:library', value)
  }, JSON.stringify(library))
  await page.route('https://flux.exemple.test/**', (route) => route.fulfill({ status: 404 }))
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/')
  return { errors }
}

/** noms visibles de la liste, dans l'ordre ; les radios d'un dossier ouvert sont préfixées par « › » */
async function order(page: Page) {
  return page.locator('.library [data-id]').evaluateAll((rows) =>
    rows.map((row) => {
      const main = row.querySelector('.row-main')
      const name = Array.from(main?.childNodes ?? [])
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent)
        .join('')
        .trim()
      return (row as HTMLElement).dataset.parent ? `› ${name}` : name
    }),
  )
}

const row = (page: Page, name: string) =>
  page.locator('.library [data-id]').filter({ has: page.locator('.row-main', { hasText: name }) })

async function drag(page: Page, source: Locator, target: Locator, ratio: number) {
  const grip = await source.locator('.grip').boundingBox()
  const box = await target.boundingBox()
  if (!grip || !box) throw new Error('élément introuvable')
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 3, box.y + box.height * ratio, { steps: 8 })
  await page.mouse.up()
}

async function openOptions(page: Page, tab: 'Ajouter' | 'Playlists') {
  const panel = page.getByRole('complementary', { name: 'Options' })
  if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Options' }).click()
  await panel.getByRole('tab', { name: tab }).click()
  return panel
}

async function reorganize(page: Page) {
  await openOptions(page, 'Playlists')
  await page.getByRole('button', { name: 'Réorganiser la liste' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('complementary', { name: 'Options' })).toBeHidden()
}

async function stored(page: Page) {
  await page.waitForTimeout(500)
  return page.evaluate(() => localStorage.getItem('radiolala:library') ?? '')
}

test('glisser-déposer : réordonner, ranger dans un dossier, en sortir', async ({ page }) => {
  const { errors } = await setup(page)
  await expect(page.locator('.grip')).toHaveCount(0)
  await reorganize(page)

  await drag(page, row(page, 'Delta'), row(page, 'Alpha'), 0.2)
  expect(await order(page)).toEqual(['Delta', 'Alpha', 'Dossier', 'Charlie'])

  await drag(page, row(page, 'Alpha'), row(page, 'Dossier'), 0.7)
  expect(await order(page)).toEqual(['Delta', 'Dossier', '› Bravo', '› Alpha', 'Charlie'])

  await drag(page, row(page, 'Bravo'), row(page, 'Charlie'), 0.8)
  expect(await order(page)).toEqual(['Delta', 'Dossier', '› Alpha', 'Charlie', 'Bravo'])

  await page.reload()
  await page.locator('.folder .row-main').click()
  expect(await order(page)).toEqual(['Delta', 'Dossier', '› Alpha', 'Charlie', 'Bravo'])
  expect(errors).toEqual([])
})

test('Échap annule un déplacement', async ({ page }) => {
  await setup(page)
  await reorganize(page)
  const grip = await row(page, 'Delta').locator('.grip').boundingBox()
  const target = await row(page, 'Alpha').boundingBox()
  if (!grip || !target) throw new Error('élément introuvable')
  await page.mouse.move(grip.x + 5, grip.y + 5)
  await page.mouse.down()
  await page.mouse.move(target.x + 20, target.y + 5, { steps: 5 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  expect(await order(page)).toEqual(['Alpha', 'Dossier', 'Charlie', 'Delta'])
})

test('déplacement au clavier par la poignée', async ({ page }) => {
  await setup(page)
  await reorganize(page)
  await page.getByRole('button', { name: 'Déplacer Delta (flèches haut et bas)' }).focus()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  expect(await order(page)).toEqual(['Alpha', 'Delta', 'Dossier', 'Charlie'])
  await expect(page.getByRole('button', { name: /Déplacer Delta/ })).toBeFocused()
})

test('ajouter : radio à la main avec vérification, puis « Terminé »', async ({ page }) => {
  await setup(page)
  const panel = await openOptions(page, 'Ajouter')
  await expect(panel.getByLabel('Nom', { exact: true })).toHaveCount(0)
  await panel.getByRole('button', { name: 'Radio', exact: true }).click()
  await panel.getByRole('button', { name: 'À la main' }).click()
  await panel.getByLabel('Nom', { exact: true }).fill('Écho')
  await panel.getByLabel('Adresse du flux').fill('javascript:alert(1)')
  await panel.getByRole('button', { name: 'Ajouter', exact: true }).click()
  await expect(panel.getByText('Indiquez une adresse commençant par http://')).toBeVisible()

  await panel.getByLabel('Adresse du flux').fill('https://flux.exemple.test/echo.mp3')
  await panel.getByText('Plus de détails').click()
  await panel.getByLabel('Genres').fill('Jazz, soul')
  await panel.getByLabel('Pays').selectOption('BE')
  await panel.getByLabel('Dossier').selectOption({ label: 'Dossier' })
  await panel.getByRole('button', { name: 'Ajouter', exact: true }).click()
  await expect(panel.getByText('« Écho » ajoutée dans « Tests ».')).toBeVisible()
  await expect(panel.getByLabel('Nom', { exact: true })).toHaveCount(0)

  expect(await order(page)).toEqual(['Alpha', 'Dossier', '› Bravo', '› Écho', 'Charlie', 'Delta'])
  await panel.getByRole('button', { name: 'Ajouter une autre radio' }).click()
  await expect(panel.getByLabel('Nom', { exact: true })).toHaveValue('')
  await panel.getByRole('button', { name: 'À la main' }).click()
  await expect(panel.getByLabel('Nom', { exact: true })).toHaveCount(0)
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Fiche de Écho' }).click()
  const sheet = page.getByRole('dialog', { name: 'Écho' })
  await expect(sheet.getByLabel('Pays')).toHaveValue('BE')
  await expect(sheet.getByLabel('Genres (séparés par des virgules)')).toHaveValue('jazz, soul')
})

test('ajouter : dossier dans une autre playlist, aperçu sans changer la courante', async ({
  page,
}) => {
  await setup(page)
  const panel = await openOptions(page, 'Playlists')
  await panel.getByRole('button', { name: 'Dupliquer Tests' }).click()
  await panel.getByRole('tab', { name: 'Ajouter' }).click()
  await panel.getByLabel('Dans').selectOption({ label: 'Copie de Tests' })
  await panel.getByRole('button', { name: 'Dossier', exact: true }).click()
  await panel.getByLabel('Nom du dossier').fill('Nouveau')
  await panel.getByRole('button', { name: 'Créer' }).click()
  await expect(panel.getByText('Dossier « Nouveau » créé dans « Copie de Tests ».')).toBeVisible()
  expect(await order(page)).toEqual(['Alpha', 'Dossier', 'Charlie', 'Delta'])

  const eye = panel.getByRole('button', { name: 'Voir « Copie de Tests » dans la liste' })
  await eye.click()
  await expect(eye).toHaveAttribute('aria-pressed', 'true')
  expect(await order(page)).toEqual(['Alpha', 'Dossier', 'Charlie', 'Delta', 'Nouveau'])
  await expect(page.getByText('Aperçu de « Copie de Tests »')).toBeVisible()
  await page.getByRole('button', { name: 'Revenir à « Tests »' }).click()
  expect(await order(page)).toEqual(['Alpha', 'Dossier', 'Charlie', 'Delta'])
  await expect(eye).toHaveAttribute('aria-pressed', 'false')

  await panel.getByRole('button', { name: 'Terminé' }).click()
  await expect(panel.getByLabel('Nom du dossier')).toHaveCount(0)
})

test('fiche radio : réglages directs, valeur refusée, sortir du dossier, tout annuler', async ({
  page,
}) => {
  await setup(page)
  await page.locator('.folder .row-main').click()
  await page.getByRole('button', { name: 'Fiche de Bravo' }).click()
  let sheet = page.getByRole('dialog', { name: 'Bravo' })
  await expect(sheet.getByRole('button', { name: 'Tout annuler' })).toHaveCount(0)

  await sheet.getByRole('button', { name: 'Renommer la radio' }).click()
  await sheet.getByLabel('Nouveau nom de la radio').fill('Bravo bis')
  await page.keyboard.press('Enter')
  sheet = page.getByRole('dialog', { name: 'Bravo bis' })
  await expect(sheet).toBeVisible()

  const streamField = sheet.getByLabel('Adresse du flux')
  await streamField.fill('javascript:alert(1)')
  await streamField.blur()
  await expect(
    sheet.getByText('Indiquez une adresse commençant par http:// ou https://.'),
  ).toBeVisible()
  expect(await stored(page)).not.toContain('javascript:')

  await sheet.getByLabel('Genres (séparés par des virgules)').fill('rock, pop')
  await sheet.getByLabel('Genres (séparés par des virgules)').blur()
  await sheet.getByLabel('Dossier de la radio').selectOption({ label: 'Aucun dossier' })
  expect(await order(page)).toEqual(['Alpha', 'Dossier', 'Charlie', 'Delta', 'Bravo bis'])
  expect(await stored(page)).toContain('"tags":["rock","pop"]')

  await sheet.getByRole('button', { name: 'Tout annuler' }).click()
  sheet = page.getByRole('dialog', { name: 'Bravo' })
  await expect(sheet.getByText(/Indiquez une adresse/)).toHaveCount(0)
  await expect(sheet.getByLabel('Adresse du flux')).toHaveValue(/Bravo\.mp3$/)
  expect(await order(page)).toEqual(['Alpha', 'Dossier', '› Bravo', 'Charlie', 'Delta'])
  await sheet.getByRole('button', { name: 'Terminé' }).click()
  await expect(sheet).toBeHidden()
})

test('supprimer un dossier en gardant ses radios', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Fiche du dossier Dossier' }).click()
  const sheet = page.getByRole('dialog', { name: 'Dossier' })
  await sheet.getByRole('button', { name: 'Supprimer le dossier' }).click()
  await sheet.getByRole('button', { name: 'Annuler' }).click()
  await sheet.getByRole('button', { name: 'Supprimer le dossier' }).click()
  await expect(sheet.getByRole('button', { name: /Supprimer avec ses 1 radio/ })).toBeVisible()
  await sheet.getByRole('button', { name: /Supprimer le dossier seul/ }).click()
  expect(await order(page)).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta'])
  await expect(page.getByText('Dossier « Dossier » supprimé.')).toBeVisible()
})

test('fiche dossier : réglages directs, puis « Tout annuler »', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Fiche du dossier Dossier' }).click()
  let sheet = page.getByRole('dialog', { name: 'Dossier' })
  await expect(sheet.getByRole('button', { name: 'Tout annuler' })).toHaveCount(0)

  await sheet.getByRole('button', { name: 'Renommer le dossier' }).click()
  await sheet.getByLabel('Nouveau nom du dossier').fill('Classique')
  await page.keyboard.press('Enter')
  sheet = page.getByRole('dialog', { name: 'Classique' })
  await expect(sheet).toBeVisible()
  expect(await order(page)).toEqual(['Alpha', 'Classique', 'Charlie', 'Delta'])

  await sheet.getByLabel('Description').fill('Pour travailler')
  await sheet.getByLabel('Description').blur()
  await sheet.getByRole('switch', { name: 'Couleur du nom personnalisée' }).check()
  await expect(sheet.getByLabel('Couleur du nom du dossier')).toBeVisible()
  const likeFolder = sheet.getByRole('button', { name: 'Comme le dossier' })
  const custom = sheet.getByRole('button', { name: 'Personnalisée' })
  await expect(custom).toHaveAttribute('aria-pressed', 'true')
  await likeFolder.click()
  await expect(likeFolder).toHaveAttribute('aria-pressed', 'true')
  await expect(custom).toHaveAttribute('aria-pressed', 'false')
  await custom.click()
  await expect(sheet.getByRole('group', { name: 'Couleur des radios' })).toBeVisible()
  await sheet.getByText('Personnalisé', { exact: true }).click()
  await expect(sheet.getByLabel('Couleur du fond du dossier ouvert')).toBeVisible()
  let saved = await stored(page)
  expect(saved).toContain('"description":"Pour travailler"')
  expect(saved).toContain('"listColor":"#198754"')
  expect(saved).toContain('"nameColor"')
  const bravo = (
    JSON.parse(saved) as { data: { playlists: { items: { radios?: { color: string }[] }[] }[] } }
  ).data.playlists[0]?.items[1]?.radios?.[0]
  expect(bravo?.color).toBe('#198754')

  await sheet.getByRole('button', { name: 'Tout annuler' }).click()
  sheet = page.getByRole('dialog', { name: 'Dossier' })
  await expect(sheet.getByRole('button', { name: 'Tout annuler' })).toHaveCount(0)
  expect(await order(page)).toEqual(['Alpha', 'Dossier', 'Charlie', 'Delta'])
  saved = await stored(page)
  expect(saved).not.toContain('Pour travailler')
  expect(saved).not.toContain('listColor')
  await sheet.getByRole('button', { name: 'Terminé' }).click()
  await expect(sheet).toBeHidden()
})

test('playlists : renommer et créer sur place, recharger la liste initiale', async ({ page }) => {
  await setup(page)
  const panel = await openOptions(page, 'Playlists')
  await panel.getByRole('button', { name: 'Renommer Tests' }).click()
  await panel.getByLabel('Nouveau nom de « Tests »').fill('Matin')
  await page.keyboard.press('Enter')
  await expect(panel.getByText('Matin', { exact: true })).toBeVisible()

  await panel.getByRole('button', { name: 'Renommer Matin' }).click()
  await panel.getByLabel('Nouveau nom de « Matin »').fill('Autre')
  await page.keyboard.press('Escape')
  await expect(panel).toBeVisible()
  await expect(panel.getByText('Matin', { exact: true })).toBeVisible()

  await panel.getByRole('button', { name: 'Nouvelle playlist' }).click()
  await panel.getByLabel('Nom de la nouvelle playlist').fill('Soir')
  await page.keyboard.press('Enter')
  await expect(panel.getByText('Soir', { exact: true })).toBeVisible()
  expect(await order(page)).toEqual(['Alpha', 'Dossier', 'Charlie', 'Delta'])

  const reload = panel.getByRole('button', { name: 'Recharger la liste initiale' })
  await reload.click()
  await expect(panel.locator('.playlists > li')).toHaveCount(3)
  await expect(reload).toHaveCount(0)
})

test('playlists : dupliquer (copie indépendante), fusionner, supprimer', async ({ page }) => {
  await setup(page)
  const sheet = await openOptions(page, 'Playlists')
  await sheet.getByRole('button', { name: 'Dupliquer Tests' }).click()
  await expect(sheet.getByText('Copie de Tests')).toBeVisible()

  await sheet.getByRole('button', { name: 'Afficher' }).click()
  await expect(sheet.locator('li.active')).toContainText('Copie de Tests')
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await page.getByRole('button', { name: 'Fiche de Alpha' }).click()
  const alpha = page.getByRole('dialog', { name: 'Alpha' })
  await alpha.getByRole('button', { name: 'Supprimer la radio' }).click()
  await expect(alpha.getByText('Supprimer « Alpha » de la playlist ?')).toBeVisible()
  await alpha.getByRole('button', { name: 'Supprimer la radio' }).click()
  expect(await order(page)).toEqual(['Dossier', 'Charlie', 'Delta'])

  await openOptions(page, 'Playlists')
  await sheet.getByRole('button', { name: 'Afficher' }).click()
  expect(await order(page)).toEqual(['Alpha', 'Dossier', 'Charlie', 'Delta'])

  await sheet.getByRole('button', { name: 'Ajouter à la courante' }).click()
  await page
    .getByRole('dialog', { name: 'Ajouter à la playlist courante' })
    .getByRole('button', { name: 'Ajouter' })
    .click()
  await expect(page.getByText('0 radio ajoutée, 3 radios déjà présentes.')).toBeVisible()

  await sheet.getByRole('button', { name: 'Supprimer Copie de Tests' }).click()
  await page
    .getByRole('dialog', { name: 'Supprimer la playlist' })
    .getByRole('button', { name: 'Supprimer' })
    .click()
  await expect(sheet.getByText('Copie de Tests')).toHaveCount(0)
  expect(await stored(page)).not.toContain('Copie de Tests')
})

test('le titre du player montre la radio en cours dans la liste', async ({ page }) => {
  await setup(page)
  await page.locator('.folder .row-main').click()
  await page.locator('.row-main', { hasText: 'Bravo' }).click()
  await page.locator('.folder .row-main').click()
  await expect(page.locator('.row-main', { hasText: 'Bravo' })).toHaveCount(0)
  await page.getByRole('heading', { level: 1 }).getByRole('button', { name: 'Bravo' }).click()
  await expect(page.locator('.row-main', { hasText: 'Bravo' })).toBeFocused()
  await expect(row(page, 'Bravo')).toHaveClass(/current/)
})
