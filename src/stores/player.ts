import { defineStore, storeToRefs } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { AudioEngine } from '@/audio/engine'
import { connectMediaSession } from '@/audio/mediaSession'
import { SleepTimer } from '@/audio/sleepTimer'
import { radiosOf, type Radio } from '@/domain/library'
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
      if (state.value.station) engine.stop(0)
    },
    { immediate: true },
  )

  let recordedStart: number | null = null
  watch(state, ({ status, startedAt, station }) => {
    if (status !== 'playing' || startedAt === null || startedAt === recordedStart || !station)
      return
    recordedStart = startedAt
    const radio = libraryStore.find(station.id)?.radio
    if (radio) historyStore.record(radio)
  })

  function play(radio: Radio) {
    settings.value.lastRadioId = radio.id
    if (radio.volume !== undefined) settings.value.volume = radio.volume
    engine.play(radio)
  }

  function stop(fadeMs = 500) {
    engine.stop(fadeMs)
  }

  function toggle(radio: Radio) {
    if (state.value.station?.id === radio.id && isActive.value) stop()
    else play(radio)
  }

  function playCurrent() {
    if (currentRadio.value) play(currentRadio.value)
  }

  function step(offset: 1 | -1) {
    const playlist = current.value?.playlist ?? libraryStore.activePlaylist
    const radios = Array.from(radiosOf(playlist), ({ radio }) => radio)
    if (radios.length === 0) return
    const index = radios.findIndex((radio) => radio.id === currentRadio.value?.id)
    const target =
      index === -1 ? (offset === 1 ? 0 : radios.length - 1) : index + offset + radios.length
    const radio = radios[target % radios.length]
    if (radio) play(radio)
  }

  function setVolume(volume: number) {
    settings.value.volume = volume
    if (currentRadio.value && volumeLocked.value) currentRadio.value.volume = volume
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

  function startSleepTimer(minutes: number) {
    settings.value.sleepTimer.minutes = minutes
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
    isActive,
    volumeLocked,
    sleepEndsAt,
    play,
    stop,
    toggle,
    playCurrent,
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
