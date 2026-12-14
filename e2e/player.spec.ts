import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'

function wav(seconds: number): Buffer {
  const rate = 8000
  const samples = rate * seconds
  const buffer = Buffer.alloc(44 + samples)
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
  for (let i = 0; i < samples; i++) {
    buffer[44 + i] = 128 + Math.round(40 * Math.sin((2 * Math.PI * 440 * i) / rate))
  }
  return buffer
}

const radio = (name: string, streamUrl: string) => ({
  kind: 'radio',
  id: randomUUID(),
  name,
  streamUrl,
  tags: [],
  languages: ['fr'],
  color: '#0d6efd',
})

const row = (page: Page, name: string) => page.locator('.row-main', { hasText: name })

async function setup(page: Page) {
  const ok = radio('Radio Test', 'https://flux.exemple.test/ok.wav')
  const broken = radio('Radio Muette', 'https://flux.exemple.test/absent.mp3')
  const playlistId = randomUUID()
  const library = {
    version: 1,
    data: {
      playlists: [{ id: playlistId, name: 'Tests', createdAt: 0, items: [ok, broken] }],
      activePlaylistId: playlistId,
    },
  }
  await page.addInitScript((value) => {
    if (!localStorage.getItem('radiolala:library')) {
      localStorage.setItem('radiolala:library', value)
    }
  }, JSON.stringify(library))

  const audio = wav(30)
  await page.route('https://flux.exemple.test/**', async (route) => {
    if (route.request().url().endsWith('/ok.wav')) {
      await route.fulfill({ status: 200, contentType: 'audio/wav', body: audio })
    } else {
      await route.fulfill({ status: 404, body: 'absent' })
    }
  })

  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('404')) errors.push(msg.text())
  })
  await page.goto('/')
  return { errors }
}

test('lecture, arrêt avec fondu, reprise de la dernière radio', async ({ page }) => {
  const { errors } = await setup(page)
  const status = page.getByRole('status').first()

  await row(page, 'Radio Test').click()
  await expect(status).toContainText('En écoute')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Radio Test')
  expect(await page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe('Radio Test')

  await page.getByRole('button', { name: 'Arrêt', exact: true }).click()
  await expect(status).toHaveText('À l’arrêt')

  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Radio Test')
  const history = await page.evaluate(() => localStorage.getItem('radiolala:history'))
  expect(history).toContain('Radio Test')
  expect(errors).toEqual([])
})

test('un clic sur la radio en cours l’arrête', async ({ page }) => {
  await setup(page)
  const status = page.getByRole('status').first()
  const button = row(page, 'Radio Test')
  await button.click()
  await expect(status).toContainText('En écoute')
  await button.click()
  await expect(status).toHaveText('À l’arrêt')
})

test('un flux absent est signalé après une nouvelle tentative', async ({ page }) => {
  await setup(page)
  await row(page, 'Radio Muette').click()
  await expect(page.getByRole('status').first()).toHaveText('Flux indisponible', {
    timeout: 10_000,
  })
  await expect(page.getByText('La radio ne répond pas')).toBeVisible()
})

test('le volume et son cadenas sont mémorisés', async ({ page }) => {
  await setup(page)
  await row(page, 'Radio Test').click()
  const slider = page.getByRole('slider', { name: 'Volume' })
  await expect(slider).toBeHidden()
  await page.getByRole('button', { name: 'Volume' }).click()
  await slider.fill('30')
  await page.getByRole('button', { name: 'Mémoriser ce volume pour cette radio' }).click()
  await page.getByRole('slider', { name: 'Volume' }).fill('80')
  await page.getByRole('button', { name: 'Arrêt', exact: true }).click()

  await page.reload()
  await page.getByRole('button', { name: 'Volume' }).click()
  await expect(page.getByRole('slider', { name: 'Volume' })).toHaveValue('80')
  await row(page, 'Radio Test').click()
  await expect(page.getByRole('slider', { name: 'Volume' })).toHaveValue('80')
  const stored = await page.evaluate(() => localStorage.getItem('radiolala:library'))
  expect(stored).toContain('"volume":0.8')
})

test('arrêt programmé : choisir, régler, démarrer, annuler', async ({ page }) => {
  await setup(page)
  await expect(page.getByRole('button', { name: 'Arrêt programmé' })).toHaveCount(0)
  await row(page, 'Radio Test').click()
  await page.getByRole('button', { name: 'Arrêt programmé' }).click()
  const drawer = page.locator('#sleep-drawer')
  const preset = drawer.getByRole('button', { name: '15 min', exact: true })
  await preset.click()
  await expect(preset).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.countdown')).toHaveCount(0)
  await expect(drawer.getByLabel('Autre').first()).toHaveValue('15')

  const fade = drawer.getByRole('group', { name: 'Fondu de fin' })
  await fade.getByRole('button', { name: 'Aucun' }).click()
  await fade.getByRole('button', { name: 'Modifier la liste (Fondu de fin)' }).click()
  await fade.getByLabel('Valeur à ajouter').fill('20')
  await fade.getByLabel('Valeur à ajouter').blur()
  await fade.getByRole('button', { name: 'Ajouter 20 s à la liste' }).click()
  await fade.getByRole('button', { name: 'Retirer 30 s de la liste' }).click()
  await fade.getByRole('button', { name: 'Terminer la modification (Fondu de fin)' }).click()
  await expect(fade.getByRole('button')).toHaveText(['', 'Aucun', '5 s', '10 s', '20 s'])

  const expected = await drawer.locator('.summary strong').textContent()
  await drawer.getByRole('button', { name: 'Démarrer' }).click()
  await expect(drawer).toBeHidden()
  await expect(page.locator('.countdown')).toHaveText(/1[45]:\d\d/)
  await expect(page.getByRole('button', { name: 'Arrêt programmé' })).toBeFocused()

  await page.getByRole('button', { name: 'Arrêt programmé' }).click()
  await expect(drawer.getByText(`Arrêt à ${expected ?? ''}`)).toBeVisible()
  await drawer.getByRole('button', { name: 'Annuler l’arrêt programmé' }).click()
  await expect(page.locator('.countdown')).toHaveCount(0)
  await expect(drawer.getByRole('button', { name: 'Démarrer' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()

  const stored = await page.evaluate(() => localStorage.getItem('radiolala:settings') ?? '')
  expect(stored).toContain('"fadePresets":[0,5,10,20]')
})

test('pendant le fondu de fin, « Arrêt… » coupe tout de suite', async ({ page }) => {
  await page.clock.install()
  await setup(page)
  await row(page, 'Radio Test').click()
  await expect(page.getByRole('status').first()).toContainText('En écoute')
  await page.getByRole('button', { name: 'Arrêt programmé' }).click()
  const drawer = page.locator('#sleep-drawer')
  await drawer.getByRole('button', { name: '15 min', exact: true }).click()
  await drawer
    .getByRole('group', { name: 'Fondu de fin' })
    .getByRole('button', { name: '30 s' })
    .click()
  await drawer.getByRole('button', { name: 'Démarrer' }).click()

  await page.clock.runFor(15 * 60_000 + 2000)
  await expect(page.getByRole('status').first()).toHaveText('Arrêt…')
  const buttons = page.locator('.player .buttons button')
  await expect(buttons).toHaveCount(1)
  await expect(buttons).toHaveAttribute('aria-label', 'Lecture')

  await page.getByRole('button', { name: 'Arrêter tout de suite' }).click()
  await expect(page.getByRole('status').first()).toHaveText('À l’arrêt')
  await expect(page.getByRole('button', { name: 'Arrêter tout de suite' })).toHaveCount(0)
})

test('seuls les boutons utiles sont affichés', async ({ page }) => {
  await setup(page)
  const buttons = () =>
    page.locator('.player .buttons button').evaluateAll((list) => list.map((b) => b.ariaLabel))
  await expect(page.locator('.player .buttons')).toHaveCount(0)

  await row(page, 'Radio Test').click()
  await expect(page.getByRole('status').first()).toContainText('En écoute')
  expect(await buttons()).toEqual(['Pause', 'Arrêt'])

  await page.getByRole('button', { name: 'Pause' }).click()
  expect(await buttons()).toEqual(['Lecture', 'Arrêt'])

  await page.getByRole('button', { name: 'Arrêt', exact: true }).click()
  await expect(page.getByRole('status').first()).toHaveText('À l’arrêt')
  expect(await buttons()).toEqual(['Lecture'])
})
