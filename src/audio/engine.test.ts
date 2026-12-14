import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AudioEngine,
  isHlsUrl,
  resolveStreamUrl,
  type EngineOptions,
  type HlsModule,
  type MediaElement,
  type Station,
} from './engine'

class FakeMedia extends EventTarget implements MediaElement {
  src = ''
  volume = 1
  currentTime = 0
  duration = Infinity
  error: unknown = null
  played = 0
  paused = 0
  playResult: () => Promise<void> = () => Promise.resolve()
  canPlayHls = ''

  play() {
    this.played++
    return this.playResult()
  }
  pause() {
    this.paused++
  }
  load() {
    this.error = null
  }
  removeAttribute(name: string) {
    if (name === 'src') this.src = ''
  }
  canPlayType() {
    return this.canPlayHls
  }
  emit(type: string) {
    this.dispatchEvent(new Event(type))
  }
  fail() {
    this.error = { code: 2 }
    this.emit('error')
  }
}

const fip: Station = { id: 'fip', name: 'Fip', streamUrl: 'https://exemple.fr/fip.aac' }
const inter: Station = { id: 'inter', name: 'Inter', streamUrl: 'https://exemple.fr/inter.aac' }

let medias: FakeMedia[]
const media = () => {
  const last = medias.at(-1)
  if (!last) throw new Error('aucun élément audio')
  return last
}

function createEngine(options: EngineOptions = {}) {
  return new AudioEngine({
    createMedia: () => {
      const m = new FakeMedia()
      medias.push(m)
      return m
    },
    secureContext: false,
    scheduler: (callback) => {
      const id = setTimeout(callback, 16)
      return () => {
        clearTimeout(id)
      }
    },
    retryDelays: [1000, 2000],
    initialRetryDelays: [1500],
    stallTimeout: 10_000,
    ...options,
  })
}

beforeEach(() => {
  medias = []
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('utilitaires', () => {
  it('passe les flux http en https sur une page sécurisée, en gardant le lien de secours', () => {
    expect(resolveStreamUrl('http://a.fr/x', true)).toEqual({
      url: 'https://a.fr/x',
      fallbackUrl: 'http://a.fr/x',
    })
    expect(resolveStreamUrl('http://a.fr/x', false)).toEqual({
      url: 'http://a.fr/x',
      fallbackUrl: null,
    })
    expect(resolveStreamUrl('https://a.fr/x', true).fallbackUrl).toBeNull()
  })

  it('reconnaît les flux HLS', () => {
    expect(isHlsUrl('https://a.fr/live/radio.M3U8?token=1')).toBe(true)
    expect(isHlsUrl('https://a.fr/radio.mp3')).toBe(false)
    expect(isHlsUrl('pas une adresse')).toBe(false)
  })
})

describe('lecture et arrêt', () => {
  it('passe par chargement puis lecture', () => {
    const engine = createEngine()
    engine.volume = 0.6
    engine.play(fip)
    expect(engine.state.status).toBe('loading')
    expect(media().src).toBe(fip.streamUrl)
    expect(media().volume).toBe(0.6)
    media().emit('playing')
    expect(engine.state).toMatchObject({ status: 'playing', live: true, station: fip })
    expect(engine.state.startedAt).not.toBeNull()
  })

  it('ignore un second clic pendant le chargement', () => {
    const engine = createEngine()
    engine.play(fip)
    engine.play(fip)
    expect(medias).toHaveLength(1)
  })

  it('arrête avec un fondu puis rétablit le volume', () => {
    const engine = createEngine()
    engine.volume = 0.8
    engine.play(fip)
    const m = media()
    m.emit('playing')
    engine.stop(500)
    expect(engine.state.status).toBe('stopping')
    vi.advanceTimersByTime(250)
    expect(m.volume).toBeLessThan(0.8)
    expect(m.volume).toBeGreaterThan(0)
    vi.advanceTimersByTime(300)
    expect(engine.state.status).toBe('idle')
    expect(m.src).toBe('')
    expect(m.volume).toBe(0.8)
  })

  it('un arrêt sans fondu pendant le fondu coupe tout de suite', () => {
    const engine = createEngine()
    engine.volume = 0.8
    engine.play(fip)
    const m = media()
    m.emit('playing')
    engine.stop(60_000)
    vi.advanceTimersByTime(1000)
    engine.stop(500)
    expect(engine.state.status).toBe('stopping')
    engine.stop(0)
    expect(engine.state.status).toBe('idle')
    expect(m.src).toBe('')
    expect(m.volume).toBe(0.8)
  })

  it('reprend sans couper si on relance pendant le fondu', () => {
    const engine = createEngine()
    engine.volume = 0.8
    engine.play(fip)
    media().emit('playing')
    engine.stop(500)
    vi.advanceTimersByTime(200)
    engine.play(fip)
    expect(engine.state.status).toBe('playing')
    expect(media().volume).toBe(0.8)
    expect(medias).toHaveLength(1)
    vi.advanceTimersByTime(1000)
    expect(engine.state.status).toBe('playing')
  })

  it('change de radio avec un nouvel élément audio, sans interférence de l’ancien', () => {
    const engine = createEngine()
    engine.play(fip)
    const first = media()
    first.emit('playing')
    engine.play(inter)
    expect(first.src).toBe('')
    first.emit('playing')
    first.fail()
    expect(engine.state).toMatchObject({ status: 'loading', station: inter })
  })

  it('arrête net pendant le chargement', () => {
    const engine = createEngine()
    engine.play(fip)
    engine.stop()
    expect(engine.state.status).toBe('idle')
  })

  it('ne met en pause que les fichiers, pas les flux en direct', () => {
    const engine = createEngine()
    engine.play(fip)
    media().emit('playing')
    engine.pause()
    expect(engine.state.status).toBe('playing')

    engine.play(inter)
    media().duration = 300
    media().emit('playing')
    engine.pause()
    expect(engine.state.status).toBe('paused')
    engine.play(inter)
    expect(engine.state.status).toBe('loading')
    media().emit('playing')
    expect(engine.state.status).toBe('playing')
  })

  it('relance un flux en direct mis en pause par le système (casque débranché)', () => {
    const engine = createEngine()
    engine.play(fip)
    media().emit('playing')
    media().emit('pause')
    expect(engine.state.status).toBe('paused')
    engine.resume()
    expect(medias).toHaveLength(2)
    expect(engine.state.status).toBe('loading')
  })

  it('applique le volume immédiatement, sauf pendant un fondu', () => {
    const engine = createEngine()
    engine.play(fip)
    media().emit('playing')
    engine.volume = 0.3
    expect(media().volume).toBe(0.3)
    engine.stop(500)
    engine.volume = 0.9
    vi.advanceTimersByTime(600)
    expect(media().volume).toBe(0.9)
    expect(engine.volume).toBe(0.9)
  })
})

describe('erreurs et reconnexion', () => {
  it('réessaie une fois un flux qui ne démarre pas, puis abandonne', () => {
    const engine = createEngine()
    engine.play(fip)
    media().fail()
    expect(engine.state).toMatchObject({ status: 'reconnecting', attempt: 1 })
    vi.advanceTimersByTime(1500)
    expect(media().src).toBe(fip.streamUrl)
    media().fail()
    expect(engine.state).toMatchObject({
      status: 'error',
      failure: { reason: 'unavailable', fallbackUrl: null },
    })
  })

  it('propose le lien http quand la version https échoue', () => {
    const engine = createEngine({ secureContext: true })
    engine.play({ ...fip, streamUrl: 'http://exemple.fr/fip.aac' })
    expect(media().src).toBe('https://exemple.fr/fip.aac')
    media().fail()
    expect(engine.state.failure).toEqual({
      reason: 'unavailable',
      fallbackUrl: 'http://exemple.fr/fip.aac',
    })
  })

  it('se reconnecte après une coupure en cours d’écoute, en gardant le compteur', () => {
    const engine = createEngine()
    engine.play(fip)
    media().emit('playing')
    const startedAt = engine.state.startedAt
    media().fail()
    expect(engine.state.status).toBe('reconnecting')
    vi.advanceTimersByTime(1000)
    media().fail()
    vi.advanceTimersByTime(2000)
    media().emit('playing')
    expect(engine.state).toMatchObject({ status: 'playing', attempt: 0, startedAt })
  })

  it('abandonne après la dernière tentative', () => {
    const engine = createEngine()
    engine.play(fip)
    media().emit('playing')
    media().fail()
    vi.advanceTimersByTime(1000)
    media().fail()
    vi.advanceTimersByTime(2000)
    media().fail()
    expect(engine.state.status).toBe('error')
  })

  it('réessaie tout de suite au retour du réseau', () => {
    const engine = createEngine()
    engine.play(fip)
    media().emit('playing')
    media().fail()
    expect(media().src).toBe('')
    window.dispatchEvent(new Event('online'))
    expect(media().src).toBe(fip.streamUrl)
  })

  it('considère un flux muet trop longtemps comme coupé', () => {
    const engine = createEngine()
    engine.play(fip)
    media().emit('playing')
    media().emit('waiting')
    expect(engine.state.buffering).toBe(true)
    vi.advanceTimersByTime(10_000)
    expect(engine.state.status).toBe('reconnecting')
  })

  it('reconnecte un flux en direct terminé, mais pas un fichier', () => {
    const engine = createEngine()
    engine.play(fip)
    media().emit('playing')
    media().emit('ended')
    expect(engine.state.status).toBe('reconnecting')

    engine.play(inter)
    media().duration = 120
    media().emit('playing')
    media().emit('ended')
    expect(engine.state.status).toBe('idle')
  })

  it('signale une lecture bloquée par le navigateur', async () => {
    const blocked = createEngine({
      createMedia: () => {
        const m = new FakeMedia()
        m.playResult = () => Promise.reject(new DOMException('non', 'NotAllowedError'))
        medias.push(m)
        return m
      },
    })
    blocked.play(fip)
    await vi.waitFor(() => {
      expect(blocked.state.failure?.reason).toBe('blocked')
    })
  })
})

describe('HLS', () => {
  const hlsStation: Station = { id: 'hls', name: 'HLS', streamUrl: 'https://a.fr/live.m3u8' }

  it('utilise la lecture native quand elle existe', () => {
    const loadHls = vi.fn()
    const engine = createEngine({
      loadHls,
      createMedia: () => {
        const m = new FakeMedia()
        m.canPlayHls = 'maybe'
        medias.push(m)
        return m
      },
    })
    engine.play(hlsStation)
    expect(media().src).toBe(hlsStation.streamUrl)
    expect(loadHls).not.toHaveBeenCalled()
  })

  it('charge hls.js à la demande sinon', async () => {
    const instances: { url?: string; destroyed: boolean }[] = []
    const Hls = class {
      static isSupported = () => true
      static Events = { ERROR: 'hlsError' }
      state: { url?: string; destroyed: boolean } = { destroyed: false }
      constructor() {
        instances.push(this.state)
      }
      on() {}
      attachMedia() {}
      loadSource(url: string) {
        this.state.url = url
      }
      destroy() {
        this.state.destroyed = true
      }
    } as unknown as HlsModule
    const engine = createEngine({ loadHls: () => Promise.resolve(Hls) })
    engine.play(hlsStation)
    await vi.waitFor(() => {
      expect(instances[0]?.url).toBe(hlsStation.streamUrl)
    })
    engine.stop(0)
    expect(instances[0]?.destroyed).toBe(true)
  })

  it('signale un navigateur sans prise en charge', async () => {
    const Hls = { isSupported: () => false, Events: { ERROR: 'e' } } as unknown as HlsModule
    const engine = createEngine({ loadHls: () => Promise.resolve(Hls) })
    engine.play(hlsStation)
    await vi.waitFor(() => {
      expect(engine.state.failure?.reason).toBe('unsupported')
    })
  })
})

describe('reconnexion qui traîne', () => {
  it('compte comme un échec un serveur qui ne répond plus pendant une tentative', () => {
    const engine = createEngine()
    engine.play(fip)
    media().emit('playing')
    media().fail()
    vi.advanceTimersByTime(1000)
    expect(engine.state.status).toBe('reconnecting')
    vi.advanceTimersByTime(10_000)
    expect(engine.state.attempt).toBe(2)
  })
})

describe('durée des flux', () => {
  it('traite un flux HLS comme du direct, même avec une durée finie', () => {
    const engine = createEngine({
      createMedia: () => {
        const m = new FakeMedia()
        m.canPlayHls = 'maybe'
        m.duration = 30
        medias.push(m)
        return m
      },
    })
    engine.play({ id: 'h', name: 'H', streamUrl: 'https://a.fr/live.m3u8' })
    media().emit('playing')
    expect(engine.state.live).toBe(true)
  })
})
