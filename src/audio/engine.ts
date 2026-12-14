import { defaultScheduler, fadeVolume, type Scheduler } from './fade'

export interface Station {
  readonly id: string
  readonly name: string
  readonly streamUrl: string
}

export type Status =
  'idle' | 'loading' | 'playing' | 'paused' | 'stopping' | 'reconnecting' | 'error'
export type FailureReason = 'unavailable' | 'blocked' | 'unsupported'

export interface EngineState {
  readonly status: Status
  readonly station: Station | null
  /** en lecture mais en attente de données */
  readonly buffering: boolean
  /** flux en direct (durée infinie), par opposition à un fichier */
  readonly live: boolean
  /** début de l'écoute, conservé pendant les reconnexions */
  readonly startedAt: number | null
  readonly attempt: number
  readonly failure: { readonly reason: FailureReason; readonly fallbackUrl: string | null } | null
}

export interface MediaElement extends EventTarget {
  src: string
  volume: number
  currentTime: number
  readonly duration: number
  readonly error: unknown
  play(): Promise<void>
  pause(): void
  load(): void
  removeAttribute(name: string): void
  canPlayType(type: string): string
}

interface HlsInstance {
  on(event: string, callback: (event: string, data: { fatal: boolean }) => void): void
  attachMedia(media: HTMLMediaElement): void
  loadSource(url: string): void
  destroy(): void
}

export interface HlsModule {
  isSupported(): boolean
  readonly Events: { readonly ERROR: string }
  new (config: {
    enableWorker: boolean
    enableID3MetadataCues: boolean
    enableEmsgMetadataCues: boolean
    enableDateRangeMetadataCues: boolean
    enableCEA708Captions: boolean
  }): HlsInstance
}

export interface EngineOptions {
  createMedia?: () => MediaElement
  /** page servie en https : les flux http y sont bloqués */
  secureContext?: boolean
  loadHls?: () => Promise<HlsModule>
  /** délais avant chaque nouvelle tentative quand le flux coupe pendant l'écoute */
  retryDelays?: readonly number[]
  /** idem quand le flux ne démarre pas */
  initialRetryDelays?: readonly number[]
  /** attente maximale de données avant de considérer le flux comme coupé */
  stallTimeout?: number
  now?: () => number
  scheduler?: Scheduler
}

const INITIAL_STATE: EngineState = {
  status: 'idle',
  station: null,
  buffering: false,
  live: true,
  startedAt: null,
  attempt: 0,
  failure: null,
}

export function resolveStreamUrl(
  url: string,
  secureContext: boolean,
): { url: string; fallbackUrl: string | null } {
  if (secureContext && /^http:/i.test(url))
    return { url: `https:${url.slice(5)}`, fallbackUrl: url }
  return { url, fallbackUrl: null }
}

export function isHlsUrl(url: string): boolean {
  try {
    return new URL(url).pathname.toLowerCase().endsWith('.m3u8')
  } catch {
    return false
  }
}

const loadHlsLight = async (): Promise<HlsModule> => (await import('hls.js/light')).default

export class AudioEngine {
  readonly #createMedia: () => MediaElement
  readonly #secure: boolean
  readonly #loadHls: () => Promise<HlsModule>
  readonly #retryDelays: readonly number[]
  readonly #initialRetryDelays: readonly number[]
  readonly #stallTimeout: number
  readonly #now: () => number
  readonly #scheduler: Scheduler
  readonly #listeners = new Set<(state: EngineState) => void>()

  #state = INITIAL_STATE
  #media: MediaElement | undefined
  #unlisten: AbortController | undefined
  #hls: HlsInstance | undefined
  #session = 0
  #volume = 1
  #url = ''
  #fallbackUrl: string | null = null
  #attempt = 0
  #cancelFade: (() => void) | undefined
  #retryTimer: ReturnType<typeof setTimeout> | undefined
  #stallTimer: ReturnType<typeof setTimeout> | undefined

  constructor(options: EngineOptions = {}) {
    this.#createMedia = options.createMedia ?? (() => new Audio())
    this.#secure = options.secureContext ?? window.location.protocol === 'https:'
    this.#loadHls = options.loadHls ?? loadHlsLight
    this.#retryDelays = options.retryDelays ?? [1000, 2000, 4000, 8000, 15_000]
    this.#initialRetryDelays = options.initialRetryDelays ?? [1500]
    this.#stallTimeout = options.stallTimeout ?? 20_000
    this.#now = options.now ?? Date.now
    this.#scheduler = options.scheduler ?? defaultScheduler
    window.addEventListener('online', this.#onOnline)
  }

  get state(): EngineState {
    return this.#state
  }

  get volume(): number {
    return this.#volume
  }

  set volume(value: number) {
    this.#volume = Math.min(1, Math.max(0, value))
    if (this.#media && !this.#cancelFade) this.#media.volume = this.#volume
  }

  get currentTime(): number {
    return this.#media?.currentTime ?? 0
  }

  subscribe(listener: (state: EngineState) => void): () => void {
    this.#listeners.add(listener)
    listener(this.#state)
    return () => this.#listeners.delete(listener)
  }

  play(station: Station): void {
    const current = this.#state.station
    if (current?.id === station.id && current.streamUrl === station.streamUrl) {
      switch (this.#state.status) {
        case 'stopping':
          this.#stopFade()
          this.#set({ status: 'playing' })
          return
        case 'paused':
          this.resume()
          return
        case 'loading':
        case 'playing':
        case 'reconnecting':
          return
        default:
      }
    }
    this.#start(station)
  }

  stop(fadeMs = 500): void {
    const { status, buffering } = this.#state
    if (status === 'stopping') {
      // un second arrêt sans fondu coupe tout de suite (fondu de fin trop long)
      if (fadeMs === 0) this.#halt()
      return
    }
    if (status === 'playing' && !buffering && fadeMs > 0 && this.#media) {
      this.#set({ status: 'stopping' })
      this.#cancelFade = fadeVolume(
        this.#media,
        0,
        fadeMs,
        () => {
          this.#cancelFade = undefined
          this.#halt()
        },
        { scheduler: this.#scheduler, now: this.#now },
      )
      return
    }
    this.#halt()
  }

  pause(): void {
    if (this.#state.status !== 'playing' || this.#state.live) return
    this.#set({ status: 'paused', buffering: false })
    this.#media?.pause()
  }

  resume(): void {
    const { status, station, live } = this.#state
    if (status !== 'paused' || !station) return
    if (live || !this.#media) {
      this.#start(station)
      return
    }
    this.#set({ status: 'loading' })
    this.#armStall()
    this.#media.play().catch((error: unknown) => {
      this.#onPlayRejected(error, this.#session)
    })
  }

  destroy(): void {
    this.#teardown()
    this.#listeners.clear()
    window.removeEventListener('online', this.#onOnline)
  }

  #set(patch: Partial<EngineState>): void {
    this.#state = { ...this.#state, ...patch }
    for (const listener of this.#listeners) listener(this.#state)
  }

  #start(station: Station): void {
    this.#teardown()
    const { url, fallbackUrl } = resolveStreamUrl(station.streamUrl, this.#secure)
    this.#url = url
    this.#fallbackUrl = fallbackUrl
    this.#attempt = 0
    this.#set({ ...INITIAL_STATE, status: 'loading', station })
    const media = this.#createMedia()
    this.#media = media
    this.#listen(media)
    void this.#load()
  }

  async #load(): Promise<void> {
    const media = this.#media
    if (!media) return
    const session = this.#session
    this.#armStall()
    media.volume = this.#volume
    if (isHlsUrl(this.#url) && media.canPlayType('application/vnd.apple.mpegurl') === '') {
      let Hls: HlsModule
      try {
        Hls = await this.#loadHls()
      } catch {
        if (session === this.#session) this.#fail('unavailable')
        return
      }
      if (session !== this.#session) return
      if (!Hls.isSupported()) {
        this.#fail('unsupported')
        return
      }
      const hls = new Hls({
        enableWorker: false,
        enableID3MetadataCues: false,
        enableEmsgMetadataCues: false,
        enableDateRangeMetadataCues: false,
        enableCEA708Captions: false,
      })
      this.#hls = hls
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal && session === this.#session) this.#onFailure()
      })
      hls.attachMedia(media as unknown as HTMLMediaElement)
      hls.loadSource(this.#url)
    } else {
      media.src = this.#url
    }
    try {
      await media.play()
    } catch (error) {
      this.#onPlayRejected(error, session)
    }
  }

  #onPlayRejected(error: unknown, session: number): void {
    if (session !== this.#session) return
    if (error instanceof DOMException && error.name === 'NotAllowedError') this.#fail('blocked')
  }

  #listen(media: MediaElement): void {
    const controller = new AbortController()
    this.#unlisten = controller
    const on = (type: string, handler: () => void) => {
      media.addEventListener(type, handler, { signal: controller.signal })
    }
    const isActive = () => ['loading', 'playing', 'reconnecting'].includes(this.#state.status)

    on('playing', () => {
      if (!isActive()) return
      this.#clearTimers()
      this.#attempt = 0
      this.#set({
        status: 'playing',
        buffering: false,
        attempt: 0,
        live: this.#isLive(media),
        startedAt: this.#state.startedAt ?? this.#now(),
      })
    })
    on('waiting', () => {
      if (this.#state.status !== 'playing') return
      this.#set({ buffering: true })
      this.#armStall()
    })
    on('pause', () => {
      if (this.#state.status === 'playing') this.#set({ status: 'paused', buffering: false })
    })
    on('ended', () => {
      if (this.#state.status !== 'playing') return
      if (this.#state.live) this.#onFailure()
      else this.#halt()
    })
    on('error', () => {
      if (media.error && this.#isLoading()) this.#onFailure()
    })
    on('durationchange', () => {
      if (isActive()) this.#set({ live: this.#isLive(media) })
    })
  }

  #onFailure(): void {
    this.#clearTimers()
    let delays = this.#retryDelays
    if (this.#state.startedAt === null) delays = this.#fallbackUrl ? [] : this.#initialRetryDelays
    const delay = delays[this.#attempt]
    if (delay === undefined) {
      this.#fail('unavailable')
      return
    }
    this.#attempt++
    this.#unload()
    this.#set({ status: 'reconnecting', buffering: false, attempt: this.#attempt })
    this.#retryTimer = setTimeout(() => {
      this.#retryTimer = undefined
      void this.#load()
    }, delay)
  }

  // via hls.js, un direct a une durée finie (sa fenêtre glissante) : tout flux HLS est traité
  // comme du direct
  #isLive(media: MediaElement): boolean {
    return isHlsUrl(this.#url) || !Number.isFinite(media.duration)
  }

  /** un flux est en cours de chargement ou de lecture (hors attente entre deux tentatives) */
  #isLoading(): boolean {
    const { status } = this.#state
    if (status === 'reconnecting') return this.#retryTimer === undefined
    return status === 'loading' || status === 'playing'
  }

  readonly #onOnline = (): void => {
    if (this.#state.status !== 'reconnecting' || this.#retryTimer === undefined) return
    clearTimeout(this.#retryTimer)
    this.#retryTimer = undefined
    void this.#load()
  }

  #fail(reason: FailureReason): void {
    this.#clearTimers()
    this.#unload()
    this.#set({
      status: 'error',
      buffering: false,
      failure: { reason, fallbackUrl: this.#fallbackUrl },
    })
  }

  #halt(): void {
    this.#teardown()
    this.#set({ status: 'idle', buffering: false, startedAt: null, attempt: 0, failure: null })
  }

  #armStall(): void {
    clearTimeout(this.#stallTimer)
    this.#stallTimer = setTimeout(() => {
      const { status, buffering } = this.#state
      if (this.#isLoading() && (status !== 'playing' || buffering)) this.#onFailure()
    }, this.#stallTimeout)
  }

  #clearTimers(): void {
    clearTimeout(this.#retryTimer)
    clearTimeout(this.#stallTimer)
    this.#retryTimer = undefined
    this.#stallTimer = undefined
  }

  #stopFade(): void {
    this.#cancelFade?.()
    this.#cancelFade = undefined
    if (this.#media) this.#media.volume = this.#volume
  }

  #unload(): void {
    this.#session++
    this.#hls?.destroy()
    this.#hls = undefined
    const media = this.#media
    if (!media) return
    media.pause()
    media.removeAttribute('src')
    media.load()
  }

  #teardown(): void {
    this.#clearTimers()
    this.#stopFade()
    this.#unload()
    this.#unlisten?.abort()
    this.#unlisten = undefined
    this.#media = undefined
  }
}
