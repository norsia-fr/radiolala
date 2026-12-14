import { defineStore, storeToRefs } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { AudioEngine } from '@/audio/engine'
import { connectMediaSession } from '@/audio/mediaSession'
import { SleepTimer } from '@/audio/sleepTimer'
import { cloneData, newId } from '@/domain/common'
import { radiosOf, type Radio, type RadioData } from '@/domain/library'
import { useHistoryStore } from './history'
import { useLibraryStore } from './library'
import { useSettingsStore } from './settings'

const artwork = (size: number): MediaImage => ({
  src: new URL(`icones/icon-radiolala-${String(size)}.png`, document.baseURI).href,
  sizes: `${String(size)}x${String(size)}`,
  type: 'image/png',
})

export const usePlayerStore = defineStore('player', () => {
  const { settings } = storeToRefs(useSettingsStore())
  const libraryStore = useLibraryStore()
  const historyStore = useHistoryStore()

  const engine = new AudioEngine()
  const state = shallowRef(engine.state)
  engine.subscribe((next) => {
    state.value = next
  })

  const current = computed(() =>
    settings.value.lastRadioId ? libraryStore.find(settings.value.lastRadioId) : undefined,
  )
  const currentRadio = computed<Radio | null>(() => current.value?.radio ?? null)
  /** radio écoutée hors de la bibliothèque (historique, recherche) : prioritaire sur currentRadio */
  const preview = shallowRef<Radio | null>(null)
  const nowPlaying = computed(() => preview.value ?? currentRadio.value)
  /** le son sort ou va sortir : un clic sur la radio en cours l'arrête */
  const isActive = computed(() =>
    ['loading', 'playing', 'reconnecting'].includes(state.value.status),
  )
  const volumeLocked = computed(() => currentRadio.value?.volume !== undefined)

  watch(
    () => settings.value.volume,
    (volume) => {
      engine.volume = volume
    },
    { immediate: true },
  )

  watch(
    currentRadio,
    (radio) => {
      if (radio) return
      if (settings.value.lastRadioId) settings.value.lastRadioId = null
      if (state.value.station && !preview.value) engine.stop(0)
    },
    { immediate: true },
  )

  let recordedStart: number | null = null
  watch(state, ({ status, startedAt, station }) => {
    if (status !== 'playing' || startedAt === null || startedAt === recordedStart || !station)
      return
    recordedStart = startedAt
    const radio =
      preview.value?.id === station.id ? preview.value : libraryStore.find(station.id)?.radio
    if (radio) historyStore.record(radio)
  })

  // Temps d'écoute : compté pendant la lecture effective, versé dans l'historique toutes les
  // 15 s et à chaque changement d'état (secondes entières, le reste est reporté).
  let segment: { streamUrl: string; since: number } | null = null

  function flushListening(now = Date.now()) {
    if (!segment) return
    const seconds = Math.floor((now - segment.since) / 1000)
    if (seconds <= 0) return
    segment.since += seconds * 1000
    historyStore.addListened(segment.streamUrl, seconds)
  }

  watch(state, ({ status, buffering, station }) => {
    const streamUrl = status === 'playing' && !buffering ? station?.streamUrl : undefined
    if (segment?.streamUrl === streamUrl) return
    flushListening()
    segment = streamUrl ? { streamUrl, since: Date.now() } : null
  })
  setInterval(() => {
    flushListening()
  }, 15_000)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushListening()
  })

  function play(radio: Radio) {
    preview.value = null
    settings.value.lastRadioId = radio.id
    if (radio.volume !== undefined) settings.value.volume = radio.volume
    engine.play(radio)
  }

  function stop(fadeMs = 500) {
    engine.stop(fadeMs)
  }

  /** écoute une radio qui n'est pas (ou pas forcément) dans la bibliothèque */
  function playExternal(data: RadioData) {
    const known = libraryStore.findByStreamUrl(data.streamUrl)
    if (known) {
      play(known)
      return
    }
    preview.value = { ...cloneData(data), kind: 'radio', id: newId() }
    engine.play(preview.value)
  }

  function toggle(radio: Radio) {
    if (state.value.station?.id === radio.id && isActive.value) stop()
    else play(radio)
  }

  function playCurrent() {
    if (preview.value) engine.play(preview.value)
    else if (currentRadio.value) play(currentRadio.value)
  }

  function step(offset: 1 | -1) {
    const playlist = current.value?.playlist ?? libraryStore.activePlaylist
    const radios = Array.from(radiosOf(playlist), ({ radio }) => radio)
    if (radios.length === 0) return
    const index = radios.findIndex((radio) => radio.id === nowPlaying.value?.id)
    const target =
      index === -1 ? (offset === 1 ? 0 : radios.length - 1) : index + offset + radios.length
    const radio = radios[target % radios.length]
    if (radio) play(radio)
  }

  function setVolume(volume: number) {
    settings.value.volume = volume
    if (!preview.value && currentRadio.value && volumeLocked.value) {
      currentRadio.value.volume = volume
    }
  }

  function toggleVolumeLock() {
    const radio = currentRadio.value
    if (!radio) return
    if (radio.volume === undefined) radio.volume = settings.value.volume
    else delete radio.volume
  }

  const sleepEndsAt = ref<number | null>(null)
  const sleepTimer = new SleepTimer({
    onExpire: () => {
      stop(settings.value.sleepTimer.fadeSeconds * 1000)
    },
    onChange: (endsAt) => {
      sleepEndsAt.value = endsAt
    },
  })

  function startSleepTimer(minutes: number, fadeSeconds: number) {
    settings.value.sleepTimer.minutes = minutes
    settings.value.sleepTimer.fadeSeconds = fadeSeconds
    sleepTimer.start(minutes * 60_000)
  }

  function cancelSleepTimer() {
    sleepTimer.cancel()
  }

  connectMediaSession(
    engine,
    {
      play: playCurrent,
      stop: () => {
        stop()
      },
      previous: () => {
        step(-1)
      },
      next: () => {
        step(1)
      },
    },
    [artwork(192), artwork(512)],
  )

  return {
    state,
    currentRadio,
    preview,
    nowPlaying,
    isActive,
    volumeLocked,
    sleepEndsAt,
    play,
    stop,
    toggle,
    playCurrent,
    playExternal,
    pause: () => {
      engine.pause()
    },
    resume: () => {
      engine.resume()
    },
    previous: () => {
      step(-1)
    },
    next: () => {
      step(1)
    },
    setVolume,
    toggleVolumeLock,
    startSleepTimer,
    cancelSleepTimer,
    currentTime: () => engine.currentTime,
  }
})
