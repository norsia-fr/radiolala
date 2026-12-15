import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { wav } from './audio'

async function setup(page: Page) {
  const playlistId = randomUUID()
  const library = {
    version: 1,
    data: {
      playlists: [
        {
          id: playlistId,
          name: 'Tests',
          createdAt: 0,
          items: [
            {
              kind: 'radio',
              id: randomUUID(),
              name: 'Radio Test',
              streamUrl: 'https://flux.exemple.test/ok.wav',
              tags: [],
              languages: [],
              color: '#0d6efd',
            },
          ],
        },
      ],
      activePlaylistId: playlistId,
    },
  }
  await page.addInitScript((value) => {
    if (!localStorage.getItem('radiolala:library')) {
      localStorage.setItem('radiolala:library', value)
    }
  }, JSON.stringify(library))
  const audio = wav(30)
  await page.route('https://flux.exemple.test/**', (route) =>
    route.fulfill({ status: 200, contentType: 'audio/wav', body: audio }),
  )
  await page.goto('/')
}

const rootVar = (page: Page, name: string) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n), name)

test('apparence : couleurs, forme, boutons en bas, mémorisées', async ({ page }) => {
  await setup(page)
  await page.locator('.row-main', { hasText: 'Radio Test' }).click()
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const section = page.getByRole('region', { name: 'Apparence' })

  await section.locator('summary', { hasText: 'Couleurs' }).click()
  await section.getByLabel('Fond de la page').fill('#f4f1e8')
  await expect.poll(() => rootVar(page, '--page-bg')).toBe('#f4f1e8')
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light')

  const names = section.locator('details', { has: page.getByText('Noms', { exact: true }) })
  await names.locator('summary').click()
  await names.getByTitle('Rochester').click()
  await expect(names.getByRole('radio', { name: 'Rochester' })).toBeChecked()
  await expect
    .poll(() =>
      page
        .locator('.row-main')
        .first()
        .evaluate((el) => getComputedStyle(el).fontFamily),
    )
    .toContain('Rochester')

  await names.getByRole('switch', { name: 'Ombre portée' }).check()
  await expect
    .poll(() =>
      page
        .locator('.row-main')
        .first()
        .evaluate((el) => getComputedStyle(el).textShadow),
    )
    .not.toBe('none')

  const player = section.locator('details', { has: page.getByText('Player', { exact: true }) })
  await player.locator('summary').click()
  await player.getByTitle('Dégradé vers la gauche').click()
  await expect
    .poll(() => page.locator('.player').evaluate((el) => getComputedStyle(el).backgroundImage))
    .toContain('linear-gradient(to left')
  await player.getByRole('switch', { name: 'Boutons Lecture et Arrêt en bas de l’écran' }).check()
  await expect(page.locator('html')).toHaveClass(/bottom-buttons/)
  const viewport = page.viewportSize()
  const box = await page.locator('.player .buttons').boundingBox()
  expect(box && viewport && box.y + box.height).toBeGreaterThan((viewport?.height ?? 0) - 2)

  await page.getByRole('button', { name: 'Arrêt', exact: true }).click()
  await page.waitForTimeout(600)
  await page.reload()
  await expect.poll(() => rootVar(page, '--page-bg')).toBe('#f4f1e8')
  await expect(page.locator('html')).toHaveClass(/bottom-buttons/)
  const stored = await page.evaluate(() => localStorage.getItem('radiolala:appearance') ?? '')
  expect(stored).toContain('"font":"Rochester"')
  expect(stored).toContain('"gradient":"left"')
})

test('thèmes : appliquer, annuler, enregistrer, renommer, supprimer', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Apparence' }).click()
  const row = page.locator('.library .row').first()
  const rowColor = () => row.evaluate((el) => getComputedStyle(el).backgroundColor)
  const before = await rowColor()

  await expect(page.getByRole('button', { name: 'Thème Néon nuit' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('button', { name: /Enregistrer l’apparence/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Thème Lumière du jour' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light')
  await expect.poll(rowColor).toBe('rgb(253, 226, 228)')
  await expect(page.getByRole('button', { name: 'Thème Lumière du jour' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Annuler' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')
  await expect.poll(rowColor).toBe(before)

  await page.getByRole('button', { name: 'Thème Forêt' }).click()
  await page.getByRole('button', { name: 'Au hasard' }).click()
  await expect(page.getByText('Thème « au hasard » appliqué.')).toBeVisible()
  await expect(page.getByText(/^Thème « .+ » appliqué\.$/)).toHaveCount(1)

  await page.getByRole('button', { name: 'Enregistrer l’apparence actuelle' }).click()
  await page.getByLabel('Nom du thème').fill('Le mien')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  const mine = page.getByRole('button', { name: 'Thème Le mien', exact: true })
  await expect(mine).toHaveAttribute('aria-pressed', 'true')
  await expect(mine).toBeFocused()
  await expect(page.getByRole('button', { name: /Enregistrer l’apparence/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Renommer le thème Le mien' }).click()
  await page.getByLabel('Nom du thème').fill('Le nôtre')
  await page.getByRole('button', { name: 'Renommer', exact: true }).click()
  await page.getByRole('button', { name: 'Supprimer le thème Le nôtre' }).click()
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await expect(page.locator('.theme', { hasText: /Le n/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Enregistrer l’apparence actuelle' })).toBeVisible()
})
