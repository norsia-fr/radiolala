import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'

function wav(seconds: number): Buffer {
  const rate = 8000
  const samples = rate * seconds
  const buffer = Buffer.alloc(44 + samples, 128)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + samples, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(rate, 24)
  buffer.writeUInt32LE(rate, 28)
  buffer.writeUInt16LE(1, 32)
  buffer.writeUInt16LE(8, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(samples, 40)
  return buffer
}

const radio = (name: string) => ({
  kind: 'radio',
  id: randomUUID(),
  name,
  streamUrl: `https://flux.exemple.test/${encodeURIComponent(name)}.wav`,
  tags: [],
  languages: [],
  color: '#0d6efd',
})

async function setup(page: Page, names = ['Alpha', 'Bravo'], history: unknown[] = []) {
  const playlistId = randomUUID()
  const library = {
    version: 1,
    data: {
      playlists: [{ id: playlistId, name: 'Tests', createdAt: 0, items: names.map(radio) }],
      activePlaylistId: playlistId,
    },
  }
  await page.addInitScript(
    ({ lib, hist }) => {
      if (localStorage.getItem('radiolala:library')) return
      localStorage.setItem('radiolala:library', lib)
      localStorage.setItem('radiolala:history', hist)
    },
    { lib: JSON.stringify(library), hist: JSON.stringify({ version: 2, data: history }) },
  )
  const audio = wav(30)
  await page.route('https://flux.exemple.test/**', (route) =>
    route.fulfill({ status: 200, contentType: 'audio/wav', body: audio }),
  )
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/')
  return { errors }
}

const options = (page: Page) => page.getByRole('complementary', { name: 'Options' })
const historyPanel = (page: Page) => page.getByRole('complementary', { name: 'Historique' })
const status = (page: Page) => page.locator('.player .status')

test('panneaux : ouverture, un seul à la fois, Échap, retour du focus', async ({ page }) => {
  const { errors } = await setup(page)
  await expect(options(page)).toBeHidden()
  const button = page.getByRole('button', { name: 'Options' })
  await button.click()
  await expect(options(page)).toBeVisible()
  await expect(options(page)).toBeFocused()

  await page.getByRole('button', { name: 'Historique' }).click()
  await expect(historyPanel(page)).toBeVisible()
  await expect(options(page)).toBeHidden()

  await page.keyboard.press('Escape')
  await expect(historyPanel(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Historique' })).toBeFocused()

  await button.click()
  await options(page).getByRole('tab', { name: 'Ajouter' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(options(page).getByRole('tab', { name: 'Playlists' })).toBeFocused()
  await expect(options(page).getByRole('tab', { name: 'Playlists' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await options(page).getByRole('button', { name: 'Fermer options' }).click()
  await expect(options(page)).toBeHidden()
  expect(errors).toEqual([])
})

test('rien au-dessus de la liste ; « Réorganiser » seulement si utile', async ({ page }) => {
  await setup(page, ['Seule'])
  await expect(page.locator('.library > :first-child')).toHaveJSProperty('tagName', 'UL')
  await page.getByRole('button', { name: 'Options' }).click()
  await expect(options(page).getByRole('tab')).toHaveText([
    'Ajouter',
    'Playlists',
    'Apparence',
    'Données',
  ])
  await options(page).getByRole('tab', { name: 'Playlists' }).click()
  await expect(options(page).getByRole('button', { name: 'Réorganiser la liste' })).toHaveCount(0)
})

test('playlist vide : le bouton mène à la rubrique Ajouter', async ({ page }) => {
  await setup(page, [])
  await page.locator('.empty-playlist').getByRole('button', { name: 'Ajouter une radio' }).click()
  await expect(options(page).getByRole('tab', { name: 'Ajouter' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
})

test('réorganisation : barre du bas et « Terminer »', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Options' }).click()
  await options(page).getByRole('tab', { name: 'Playlists' }).click()
  await options(page).getByRole('button', { name: 'Réorganiser la liste' }).click()
  const bar = page.getByRole('region', { name: 'Réorganisation' })
  await expect(bar).toBeVisible()
  await expect(page.locator('.grip')).toHaveCount(2)
  await bar.getByRole('button', { name: 'Terminer' }).click()
  await expect(bar).toHaveCount(0)
  await expect(page.locator('.grip')).toHaveCount(0)
})

test('historique : réécouter hors liste, ajouter, retirer en deux temps, vider', async ({
  page,
}) => {
  const { kind, id, ...outside } = radio('Ailleurs')
  const { errors } = await setup(
    page,
    ['Alpha'],
    [{ radio: outside, playedAt: Date.now() - 3e5, listenedSeconds: 3900 }],
  )
  await page.getByRole('button', { name: 'Historique' }).click()
  const panel = historyPanel(page)
  await expect(panel.getByText('il y a 5 min · 1 h 05 min d’écoute')).toBeVisible()
  await expect(panel.getByText('Temps d’écoute total : 1 h 05 min')).toBeVisible()

  await panel.getByRole('button', { name: 'Écouter Ailleurs' }).click()
  await expect(status(page)).toContainText('En écoute')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ailleurs')
  await expect(page.getByRole('button', { name: /Mémoriser ce volume/ })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Arrêter Ailleurs' })).toBeVisible()

  await panel.getByRole('button', { name: 'Ajouter Ailleurs à la playlist Tests' }).click()
  await expect(page.locator('.row-main', { hasText: 'Ailleurs' })).toBeVisible()
  await expect(panel.getByRole('button', { name: /Ajouter Ailleurs/ })).toHaveCount(0)

  await page.locator('.row-main', { hasText: 'Alpha' }).click()
  await expect(panel.locator('li')).toHaveCount(2)
  await expect(panel.locator('li').first()).toContainText('Alpha')

  await panel.getByRole('button', { name: 'Retirer Alpha de l’historique' }).click()
  await expect(panel.locator('li')).toHaveCount(2)
  await panel.getByRole('button', { name: 'Confirmer la suppression de Alpha' }).click()
  await expect(panel.locator('li')).toHaveCount(1)

  await panel.getByRole('button', { name: 'Vider' }).click()
  await page
    .getByRole('dialog', { name: 'Vider l’historique' })
    .getByRole('button', { name: 'Vider' })
    .click()
  await expect(panel.getByText('Les radios que vous écoutez apparaîtront ici.')).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Vider' })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('le temps d’écoute est compté et affiché', async ({ page }) => {
  const { kind, id, ...alpha } = radio('Alpha')
  await setup(page, ['Alpha'], [{ radio: alpha, playedAt: Date.now() - 1e6, listenedSeconds: 57 }])
  await page.locator('.row-main', { hasText: 'Alpha' }).click()
  await expect(page.getByRole('status').first()).toHaveText('En écoute')
  await page.waitForTimeout(3500)
  await page.getByRole('button', { name: 'Arrêt', exact: true }).click()
  await page.getByRole('button', { name: 'Historique' }).click()
  await expect(historyPanel(page).getByText(/à l’instant · 1 min d’écoute/)).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Fiche de Alpha' }).click()
  const sheet = page.getByRole('dialog', { name: 'Alpha' })
  await expect(sheet.getByText('Temps d’écoute')).toBeVisible()
  await expect(sheet.getByText('1 min', { exact: true })).toBeVisible()
})

test.describe('au doigt', () => {
  test.use({ hasTouch: true, viewport: { width: 400, height: 800 } })

  async function swipe(page: Page, fromX: number, toX: number) {
    const session = await page.context().newCDPSession(page)
    const y = 500
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: fromX, y }],
    })
    for (let i = 1; i <= 6; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: fromX + ((toX - fromX) * i) / 6, y }],
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  test('glissements : ouvrir et fermer chaque panneau, bord système ignoré', async ({ page }) => {
    await setup(page)
    await swipe(page, 20, 250)
    await expect(options(page)).toBeHidden()

    await swipe(page, 80, 300)
    await expect(options(page)).toBeVisible()
    await swipe(page, 300, 60)
    await expect(options(page)).toBeHidden()

    await swipe(page, 320, 100)
    await expect(historyPanel(page)).toBeVisible()
    await swipe(page, 100, 350)
    await expect(historyPanel(page)).toBeHidden()
  })

  test('petit écran : afficher une playlist ferme le panneau', async ({ page }) => {
    await setup(page)
    await page.getByRole('button', { name: 'Options' }).click()
    await options(page).getByRole('tab', { name: 'Playlists' }).click()
    await options(page)
      .getByRole('button', { name: /^Dupliquer / })
      .click()
    await options(page).getByRole('button', { name: 'Afficher' }).click()
    await expect(options(page)).toBeHidden()
  })
})
