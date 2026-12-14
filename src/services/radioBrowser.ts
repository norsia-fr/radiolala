import * as v from 'valibot'
import { RADIO_BROWSER_LANGUAGES } from '@/data/radioBrowserLanguages'
import { HttpUrlSchema, IdSchema } from '@/domain/common'
import { RadioDataSchema, type RadioData } from '@/domain/library'
import { countryName, languageName } from '@/utils/names'

const DISCOVERY_URL = 'https://all.api.radio-browser.info/json/servers'
export const FALLBACK_SERVERS = [
  'de1.api.radio-browser.info',
  'de2.api.radio-browser.info',
  'fi1.api.radio-browser.info',
]
/** un serveur annoncé par la découverte n'est accepté que s'il appartient à Radio-Browser */
const SERVER_NAME = /^[a-z0-9-]+\.api\.radio-browser\.info$/
const TIMEOUT_MS = 8000

export const RESULT_LIMITS = [10, 20, 30, 50, 100] as const

export interface SearchCriteria {
  name: string
  /** code pays ISO 3166-1, ou '' */
  country: string
  /** code langue ISO 639, ou '' */
  language: string
  genre: string
  httpsOnly: boolean
  limit: number
}

export type StationData = Omit<RadioData, 'color' | 'nameColor'>

export interface Station {
  id: string
  data: StationData
  /** date ISO du dernier contrôle réussi par Radio-Browser */
  lastCheckOk?: string
}

export class RadioBrowserError extends Error {
  constructor() {
    super('Radio-Browser ne répond pas')
    this.name = 'RadioBrowserError'
  }
}

const ServersSchema = v.array(v.looseObject({ name: v.string() }))

const RawStationSchema = v.looseObject({
  stationuuid: IdSchema,
  name: v.string(),
  url: v.optional(v.nullable(v.string())),
  url_resolved: v.optional(v.nullable(v.string())),
  homepage: v.optional(v.nullable(v.string())),
  tags: v.optional(v.nullable(v.string())),
  countrycode: v.optional(v.nullable(v.string())),
  languagecodes: v.optional(v.nullable(v.string())),
  codec: v.optional(v.nullable(v.string())),
  bitrate: v.optional(v.nullable(v.number())),
  lastcheckoktime_iso8601: v.optional(v.nullable(v.string())),
})

function validUrl(value: string | null | undefined): string | undefined {
  const result = v.safeParse(HttpUrlSchema, value ?? '')
  return result.success ? result.output : undefined
}

function splitList(value: string | null | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part !== '')
}

/** convertit une station de l'API ; chaque champ douteux est ignoré, la station seulement si son
 * nom ou son flux est inutilisable */
export function parseStation(raw: unknown): Station | null {
  const parsed = v.safeParse(RawStationSchema, raw)
  if (!parsed.success) return null
  const s = parsed.output
  const streamUrl = validUrl(s.url_resolved) ?? validUrl(s.url)
  if (!streamUrl) return null
  const country = s.countrycode?.trim().toUpperCase()
  const codec = s.codec?.trim().slice(0, 20)
  const bitrate = s.bitrate
  const candidate = {
    name: s.name.replace(/\s+/g, ' ').trim().slice(0, 120),
    streamUrl,
    homepage: validUrl(s.homepage),
    tags: splitList(s.tags)
      .filter((tag) => tag.length <= 50)
      .slice(0, 30),
    country: country && /^[A-Z]{2}$/.test(country) ? country : undefined,
    languages: splitList(s.languagecodes)
      .filter((code) => /^[a-z]{2,3}$/.test(code))
      .slice(0, 10),
    codec: codec && codec.toUpperCase() !== 'UNKNOWN' ? codec : undefined,
    bitrate:
      bitrate && Number.isInteger(bitrate) && bitrate > 0 && bitrate <= 10_000
        ? bitrate
        : undefined,
    radioBrowserId: s.stationuuid,
  }
  const defined = Object.fromEntries(
    Object.entries(candidate).filter(([, value]) => value !== undefined),
  )
  const checked = v.safeParse(RadioDataSchema, { ...defined, color: '#000000' })
  if (!checked.success) return null
  const { color: _color, ...data } = checked.output
  const lastCheckOk = s.lastcheckoktime_iso8601 ?? undefined
  return { id: s.stationuuid, data, ...(lastCheckOk ? { lastCheckOk } : {}) }
}

export function searchParams(criteria: SearchCriteria): URLSearchParams {
  const params = new URLSearchParams()
  const name = criteria.name.trim()
  if (name) params.set('name', name)
  if (criteria.country) params.set('countrycode', criteria.country)
  const language = RADIO_BROWSER_LANGUAGES[criteria.language]
  if (language) {
    params.set('language', language)
    params.set('languageExact', 'true')
  }
  const genre = criteria.genre.trim().toLowerCase()
  if (genre) params.set('tag', genre)
  if (criteria.httpsOnly) params.set('is_https', 'true')
  params.set('hidebroken', 'true')
  params.set('order', 'clickcount')
  params.set('reverse', 'true')
  params.set('limit', String(criteria.limit))
  return params
}

/** résumé lisible d'une recherche (« Aucune radio trouvée pour : … ») */
export function describeCriteria(criteria: SearchCriteria): string {
  const parts: string[] = []
  const name = criteria.name.trim()
  if (name) parts.push(`« ${name} »`)
  if (criteria.country) parts.push(countryName(criteria.country))
  if (criteria.language) parts.push(languageName(criteria.language))
  const genre = criteria.genre.trim()
  if (genre) parts.push(`genre ${genre}`)
  if (criteria.httpsOnly) parts.push('https seulement')
  return parts.length > 0 ? parts.join(' · ') : 'toutes les radios'
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j] as T, copy[i] as T]
  }
  return copy
}

/** signal annulé par l'appelant ou au bout du délai */
function withTimeout(signal: AbortSignal | undefined, ms: number) {
  const controller = new AbortController()
  const abort = () => {
    controller.abort()
  }
  const timer = setTimeout(abort, ms)
  signal?.addEventListener('abort', abort, { once: true })
  return {
    signal: controller.signal,
    done: () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
    },
  }
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>

export class RadioBrowser {
  #fetch: Fetch
  #servers: string[] | null = null

  constructor(fetchFn: Fetch = (url, init) => fetch(url, init)) {
    this.#fetch = fetchFn
  }

  /** serveur utilisé en dernier (ou le prochain essayé) */
  get server(): string | null {
    return this.#servers?.[0] ?? null
  }

  async #json(url: string, signal?: AbortSignal): Promise<unknown> {
    const timeout = withTimeout(signal, TIMEOUT_MS)
    try {
      const response = await this.#fetch(url, {
        signal: timeout.signal,
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) throw new Error(`HTTP ${String(response.status)}`)
      return await response.json()
    } finally {
      timeout.done()
    }
  }

  async #candidates(signal?: AbortSignal): Promise<string[]> {
    if (this.#servers) return this.#servers
    let found: string[] = []
    try {
      const parsed = v.safeParse(ServersSchema, await this.#json(DISCOVERY_URL, signal))
      if (parsed.success) {
        found = [...new Set(parsed.output.map((s) => s.name.toLowerCase()))].filter((name) =>
          SERVER_NAME.test(name),
        )
      }
    } catch (error) {
      if (signal?.aborted) throw error
    }
    this.#servers = [...shuffle(found), ...FALLBACK_SERVERS.filter((s) => !found.includes(s))]
    return this.#servers
  }

  /** essaie les serveurs l'un après l'autre ; celui qui répond passe en tête */
  async #get(path: string, params: URLSearchParams, signal?: AbortSignal): Promise<unknown> {
    const servers = await this.#candidates(signal)
    for (const server of [...servers]) {
      try {
        const data = await this.#json(`https://${server}${path}?${params.toString()}`, signal)
        this.#servers = [server, ...servers.filter((s) => s !== server)]
        return data
      } catch (error) {
        if (signal?.aborted) throw error
      }
    }
    throw new RadioBrowserError()
  }

  async search(criteria: SearchCriteria, signal?: AbortSignal): Promise<Station[]> {
    const data = await this.#get('/json/stations/search', searchParams(criteria), signal)
    if (!Array.isArray(data)) throw new RadioBrowserError()
    const seen = new Set<string>()
    const stations: Station[] = []
    for (const raw of data) {
      const station = parseStation(raw)
      if (!station || seen.has(station.data.streamUrl)) continue
      seen.add(station.data.streamUrl)
      stations.push(station)
    }
    return stations
  }

  /** compteur de popularité de Radio-Browser, à appeler à chaque écoute */
  countClick(id: string): void {
    const server = this.server
    if (!server || !v.is(IdSchema, id)) return
    this.#json(`https://${server}/json/url/${id}`).catch(() => undefined)
  }
}
