import { describe, expect, it, vi } from 'vitest'
import {
  describeCriteria,
  FALLBACK_SERVERS,
  parseStation,
  RadioBrowser,
  RadioBrowserError,
  searchParams,
  type SearchCriteria,
} from './radioBrowser'

const uuid = '7b6aca3d-dfa3-47dd-9f57-820b04c3f339'

const raw = (over: Record<string, unknown> = {}) => ({
  stationuuid: uuid,
  name: '  FIP\n Jazz ',
  url: 'http://exemple.test/fip',
  url_resolved: 'https://exemple.test/fip.aac',
  homepage: 'https://www.fip.fr',
  tags: 'Jazz, public radio,,' + 'x'.repeat(60),
  countrycode: 'FR',
  languagecodes: 'fr,french',
  codec: 'AAC',
  bitrate: 128,
  lastcheckoktime_iso8601: '2026-12-14T02:51:11Z',
  favicon: 'https://exemple.test/logo.png',
  ...over,
})

const criteria = (over: Partial<SearchCriteria> = {}): SearchCriteria => ({
  name: '',
  country: '',
  language: '',
  genre: '',
  httpsOnly: false,
  limit: 20,
  ...over,
})

describe('parseStation', () => {
  it('garde les champs utiles, nettoyés', () => {
    expect(parseStation(raw())).toEqual({
      id: uuid,
      lastCheckOk: '2026-12-14T02:51:11Z',
      data: {
        name: 'FIP Jazz',
        streamUrl: 'https://exemple.test/fip.aac',
        homepage: 'https://www.fip.fr',
        tags: ['jazz', 'public radio'],
        country: 'FR',
        languages: ['fr'],
        codec: 'AAC',
        bitrate: 128,
        radioBrowserId: uuid,
      },
    })
  })

  it('ignore les champs douteux sans perdre la station', () => {
    const station = parseStation(
      raw({
        url_resolved: '',
        homepage: 'javascript:alert(1)',
        countrycode: 'France',
        codec: 'UNKNOWN',
        bitrate: 0,
        tags: null,
      }),
    )
    expect(station?.data).toEqual({
      name: 'FIP Jazz',
      streamUrl: 'http://exemple.test/fip',
      tags: [],
      languages: ['fr'],
      radioBrowserId: uuid,
    })
  })

  it('refuse une station sans flux ou sans nom utilisable', () => {
    expect(parseStation(raw({ url: 'ftp://x', url_resolved: 'javascript:x' }))).toBeNull()
    expect(parseStation(raw({ name: '   ' }))).toBeNull()
    expect(parseStation(raw({ stationuuid: 'pas-un-uuid' }))).toBeNull()
    expect(parseStation('texte')).toBeNull()
  })
})

describe('searchParams', () => {
  it('encode le terme et traduit la langue', () => {
    const params = searchParams(
      criteria({ name: ' rock & roll #1 ', country: 'FR', language: 'fr', genre: ' Jazz ' }),
    )
    expect(params.toString()).toBe(
      'name=rock+%26+roll+%231&countrycode=FR&language=french&languageExact=true&tag=jazz' +
        '&hidebroken=true&order=clickcount&reverse=true&limit=20',
    )
  })

  it('n’envoie que les filtres choisis', () => {
    expect(searchParams(criteria({ httpsOnly: true, limit: 50 })).toString()).toBe(
      'is_https=true&hidebroken=true&order=clickcount&reverse=true&limit=50',
    )
  })
})

describe('describeCriteria', () => {
  it('résume la recherche', () => {
    expect(describeCriteria(criteria({ name: 'fip', country: 'FR', httpsOnly: true }))).toBe(
      '« fip » · France · https seulement',
    )
    expect(describeCriteria(criteria())).toBe('toutes les radios')
  })
})

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status })
}

describe('RadioBrowser', () => {
  it('découvre les serveurs, écarte les noms étrangers et dédoublonne les flux', async () => {
    const calls: string[] = []
    const fetchFn = vi.fn((url: string) => {
      calls.push(url)
      if (url.includes('all.api')) {
        return Promise.resolve(
          response([{ name: 'nl9.api.radio-browser.info' }, { name: 'evil.example.com' }]),
        )
      }
      return Promise.resolve(response([raw(), raw({ name: 'Doublon' }), { name: 'cassé' }]))
    })
    const client = new RadioBrowser(fetchFn)
    const stations = await client.search(criteria({ name: 'fip' }))
    expect(stations.map((s) => s.data.name)).toEqual(['FIP Jazz'])
    expect(calls[1]).toMatch(/^https:\/\/nl9\.api\.radio-browser\.info\/json\/stations\/search\?/)
    expect(client.server).toBe('nl9.api.radio-browser.info')
    expect(calls.some((url) => url.includes('evil'))).toBe(false)
  })

  it('passe au serveur suivant en cas d’échec et le garde', async () => {
    const tried: string[] = []
    const fetchFn = vi.fn((url: string) => {
      if (url.includes('all.api')) return Promise.reject(new TypeError('réseau'))
      const host = new URL(url).host
      tried.push(host)
      return Promise.resolve(tried.length === 1 ? response('erreur', 503) : response([raw()]))
    })
    const client = new RadioBrowser(fetchFn)
    await client.search(criteria())
    expect(tried).toHaveLength(2)
    expect(FALLBACK_SERVERS).toContain(tried[1])
    expect(client.server).toBe(tried[1])

    await client.search(criteria())
    expect(tried[2]).toBe(tried[1])
  })

  it('signale une panne générale', async () => {
    const client = new RadioBrowser(() => Promise.reject(new TypeError('hors ligne')))
    await expect(client.search(criteria())).rejects.toBeInstanceOf(RadioBrowserError)
  })

  it('une recherche annulée n’essaie pas les autres serveurs', async () => {
    const controller = new AbortController()
    const fetchFn = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('annulé', 'AbortError'))
        })
      })
    })
    const client = new RadioBrowser(fetchFn)
    const search = client.search(criteria(), controller.signal)
    controller.abort()
    await expect(search).rejects.toThrow('annulé')
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })
})
