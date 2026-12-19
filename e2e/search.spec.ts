import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { wav } from './audio'

const station = (name: string, url: string, over: Record<string, unknown> = {}) => ({
  stationuuid: randomUUID(),
  name,
  url,
  url_resolved: url,
  homepage: 'https://exemple.test/',
  tags: 'rock,classic rock',
  countrycode: 'FR',
  languagecodes: 'fr',
  codec: 'MP3',
  bitrate: 128,
  lastcheckoktime_iso8601: '2026-12-14T02:51:11Z',
  ...over,
})

interface Api {
  searches: URL[]
  clicks: string[]
  respond: (url: URL) => { status: number; body: unknown }
}

async function setup(page: Page) {
  const playlistId = randomUUID()
  const library = {
    version: 1,
    data: {
      playlists: [{ id: playlistId, name: 'Tests', createdAt: 0, items: [] }],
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

  const api: Api = {
    searches: [],
    clicks: [],
    respond: () => ({
      status: 200,
      body: [
        station('Rock Test', 'https://flux.exemple.test/rock.wav'),
        station('Rock Bis', 'https://flux.exemple.test/bis.wav', { countrycode: 'BE' }),
        station('Doublon', 'https://flux.exemple.test/rock.wav'),
      ],
    }),
  }
  await page.route('https://all.api.radio-browser.info/json/servers', (route) =>
    route.fulfill({ json: [{ name: 'de1.api.radio-browser.info' }] }),
  )
  await page.route(
    /^https:\/\/[a-z0-9]+\.api\.radio-browser\.info\/json\/(stations|url)\//,
    (route) => {
      const url = new URL(route.request().url())
      if (url.pathname.startsWith('/json/url/')) {
        api.clicks.push(url.pathname.slice('/json/url/'.length))
        return route.fulfill({ json: [] })
      }
      api.searches.push(url)
      const { status, body } = api.respond(url)
      return route.fulfill({ status, json: body })
    },
  )

  await page.goto('/')
  await page.getByRole('button', { name: 'Options', exact: true }).click()
  await page.getByRole('tab', { name: 'Ajouter' }).click()
  await page.getByRole('button', { name: 'Radio', exact: true }).click()
  await page.getByRole('button', { name: 'Rechercher', exact: true }).click()
  return api
}

test('rechercher avec des filtres, écouter, ajouter', async ({ page }) => {
  const api = await setup(page)
  const search = page.getByRole('search', { name: 'Rechercher une radio' })
  await expect(search).toContainText('Radio-Browser, un annuaire libre de radios.')

  await search.getByLabel('Nom de la radio').fill('rock & roll #1')
  await search.getByRole('button', { name: 'Filtres' }).click()
  await search.getByLabel('Pays').selectOption({ label: 'France' })
  await search.getByLabel('Langue').selectOption('fr')
  await search.getByRole('switch', { name: 'Flux https seulement' }).check()
  await expect(search.getByRole('button', { name: 'Filtres (3 actifs)' })).toBeVisible()
  await search.getByLabel('Nom de la radio').press('Enter')

  const status = page.locator('.search .status')
  await expect(status).toHaveText(
    '2 radios pour : « rock & roll #1 » · France · français · https seulement',
  )
  const query = api.searches[0]?.searchParams
  expect(query?.get('name')).toBe('rock & roll #1')
  expect(query?.get('countrycode')).toBe('FR')
  expect(query?.get('language')).toBe('french')
  expect(query?.get('is_https')).toBe('true')
  await expect(search).toContainText('(serveur de1.api.radio-browser.info)')

  const results = page.locator('.search .result')
  await expect(results).toHaveCount(2)
  await expect(results.first()).toContainText('France · MP3 128 kbit/s')
  await results.first().locator('summary').click()
  await expect(results.first()).toContainText('Genres')
  await expect(results.first()).toContainText('rock, classic rock')

  await page.getByRole('button', { name: 'Écouter Rock Test' }).click()
  await expect(page.getByRole('button', { name: 'Arrêter Rock Test' })).toBeVisible()
  await expect(page.locator('.player .title')).toHaveText('Rock Test')
  await expect.poll(() => api.clicks.length).toBe(1)
  await page.getByRole('button', { name: 'Arrêter Rock Test' }).click()
  await expect(page.getByRole('button', { name: 'Écouter Rock Test' })).toBeVisible()

  await page.getByRole('button', { name: 'Ajouter Rock Bis à « Tests »' }).click()
  await expect(page.getByLabel('Rock Bis est dans « Tests »')).toBeFocused()
  await expect(page.getByRole('button', { name: /Ajouter Rock Bis/ })).toHaveCount(0)
  const stored = () => page.evaluate(() => localStorage.getItem('radiolala:library') ?? '')
  await expect.poll(stored).toContain('"name":"Rock Bis"')
  expect(await stored()).toContain('"country":"BE"')
})

test('aucun résultat, puis serveur en panne', async ({ page }) => {
  const api = await setup(page)
  api.respond = () => ({ status: 200, body: [] })
  const search = page.getByRole('search', { name: 'Rechercher une radio' })
  await search.getByLabel('Nom de la radio').fill('zzz')
  await search.getByRole('button', { name: 'Rechercher' }).click()
  const status = page.locator('.search .status')
  await expect(status).toHaveText('Aucune radio trouvée pour : « zzz »')

  api.respond = () => ({ status: 503, body: 'panne' })
  await search.getByRole('button', { name: 'Rechercher' }).click()
  await expect(status).toContainText('Radio-Browser ne répond pas')
  const hosts = new Set(api.searches.slice(1).map((url) => url.host))
  expect(hosts.size).toBe(3)

  api.respond = () => ({
    status: 200,
    body: [station('Retour', 'https://flux.exemple.test/retour.wav')],
  })
  await page.getByRole('button', { name: 'Réessayer' }).click()
  await expect(status).toHaveText('1 radio pour : « zzz »')
})
