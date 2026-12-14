<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useAppStore } from '@/stores/app'
import { usePlayerStore } from '@/stores/player'
import { useSettingsStore } from '@/stores/settings'
import { useUiStore } from '@/stores/ui'
import { formatClock, formatDuration } from '@/utils/format'
import { safeUrl } from '@/utils/safeUrl'
import { useNow } from '@/utils/useNow'
import SleepSettings from './SleepSettings.vue'
import VolumeControl from './VolumeControl.vue'

const player = usePlayerStore()
const ui = useUiStore()
const { state, nowPlaying, preview, isActive, sleepEndsAt } = storeToRefs(player)
const { panel } = storeToRefs(ui)
const { needRefresh } = storeToRefs(useAppStore())
const { settings } = storeToRefs(useSettingsStore())
const now = useNow()

const status = computed(() => state.value.status)
// Chaque bouton n'apparaît que s'il a un effet : Pause pour un fichier en lecture, Lecture à
// l'arrêt, en pause, après une erreur ou pendant le fondu d'arrêt (pour l'annuler), Arrêt dès
// qu'un son sort ou va sortir.
const canPause = computed(() => status.value === 'playing' && !state.value.live)
const canPlay = computed(
  () => nowPlaying.value !== null && ['idle', 'paused', 'error', 'stopping'].includes(status.value),
)
const showStop = computed(() => isActive.value || status.value === 'paused')

const elapsed = computed(() => {
  const current = now.value
  const { startedAt, live } = state.value
  if (!live) return player.currentTime()
  return startedAt === null ? 0 : (current - startedAt) / 1000
})

/** état annoncé aux lecteurs d'écran (sans la durée, qui change chaque seconde) */
const stateLabel = computed(() => {
  const { buffering, attempt, failure } = state.value
  switch (status.value) {
    case 'loading':
      return 'Connexion…'
    case 'playing':
      return buffering ? 'Chargement…' : 'En écoute'
    case 'paused':
      return 'En pause'
    case 'stopping':
      return 'Arrêt…'
    case 'reconnecting':
      return `Reconnexion (essai ${String(attempt)})…`
    case 'error':
      if (failure?.reason === 'blocked') return 'Lecture bloquée'
      if (failure?.reason === 'unsupported') return 'Format non pris en charge'
      return 'Flux indisponible'
    default:
      return nowPlaying.value ? 'À l’arrêt' : 'Choisissez une radio'
  }
})
/** en écoute ou en pause : une icône et la durée suffisent */
const timed = computed(
  () => (status.value === 'playing' && !state.value.buffering) || status.value === 'paused',
)
/** à l'arrêt avec une radio choisie, le bouton Lecture dit déjà tout */
const showLabel = computed(() => !timed.value && !(status.value === 'idle' && nowPlaying.value))

/** barre dépliée sous le player (une seule à la fois) */
const drawer = ref<'volume' | 'sleep' | null>(null)
const canSleep = computed(() => isActive.value || sleepEndsAt.value !== null)

function toggleDrawer(name: 'volume' | 'sleep') {
  drawer.value = drawer.value === name ? null : name
}

function onEscape(event: KeyboardEvent) {
  if (!drawer.value || event.defaultPrevented) return
  event.preventDefault()
  void closeDrawer()
}

async function closeDrawer() {
  const name = drawer.value
  if (!name) return
  drawer.value = null
  await nextTick()
  document.getElementById(`${name}-button`)?.focus()
}

const sleepRemaining = computed(() =>
  sleepEndsAt.value === null ? 0 : (sleepEndsAt.value - now.value) / 1000,
)

watch(canSleep, (can) => {
  if (!can && drawer.value === 'sleep') drawer.value = null
})

const fallbackUrl = computed(() => {
  const url = state.value.failure?.fallbackUrl
  return url ? safeUrl(url) : undefined
})

function onPlay() {
  if (status.value === 'paused') player.resume()
  else player.playCurrent()
}
</script>

<template>
  <header class="player-bar" @keydown.esc="onEscape">
    <div class="player" :class="{ 'is-paused': status === 'paused' }">
      <div class="top">
        <button
          type="button"
          class="icon-button panel-button"
          :aria-label="needRefresh ? 'Options (mise à jour disponible)' : 'Options'"
          title="Options"
          :aria-expanded="panel === 'options'"
          @click="ui.togglePanel('options')"
        >
          <AppIcon name="options" />
          <span v-if="needRefresh" class="badge" aria-hidden="true"></span>
        </button>
        <p class="status">
          <span role="status" :class="{ 'visually-hidden': !showLabel }">{{ stateLabel }}</span>
          <span v-if="timed" class="elapsed" aria-hidden="true">
            <AppIcon :name="status === 'paused' ? 'pause' : 'play'" />
            {{ formatDuration(elapsed) }}
          </span>
        </p>
        <button
          v-if="canSleep"
          id="sleep-button"
          type="button"
          class="icon-button sleep-button"
          :class="{ active: drawer === 'sleep', armed: sleepEndsAt !== null }"
          aria-label="Arrêt programmé"
          :title="sleepEndsAt ? `Arrêt à ${formatClock(sleepEndsAt)}` : 'Arrêt programmé'"
          aria-controls="sleep-drawer"
          :aria-expanded="drawer === 'sleep'"
          @click="toggleDrawer('sleep')"
        >
          <AppIcon name="hourglass" />
          <span v-if="sleepEndsAt" class="countdown">{{ formatDuration(sleepRemaining) }}</span>
        </button>
        <button
          id="volume-button"
          type="button"
          class="icon-button panel-button volume-button"
          :class="{ active: drawer === 'volume' }"
          aria-label="Volume"
          title="Volume"
          aria-controls="volume-drawer"
          :aria-expanded="drawer === 'volume'"
          @click="toggleDrawer('volume')"
        >
          <AppIcon :name="settings.volume === 0 ? 'mute' : 'volume'" />
        </button>
        <button
          type="button"
          class="icon-button panel-button"
          aria-label="Historique"
          title="Historique"
          :aria-expanded="panel === 'history'"
          @click="ui.togglePanel('history')"
        >
          <AppIcon name="history" />
        </button>
      </div>

      <h1 class="title">
        <template v-if="preview">{{ preview.name }}</template>
        <button
          v-else-if="nowPlaying"
          type="button"
          :title="`Afficher ${nowPlaying.name} dans la liste`"
          @click="ui.reveal(nowPlaying.id)"
        >
          {{ nowPlaying.name }}
        </button>
        <template v-else>Radiolala</template>
      </h1>

      <p v-if="status === 'error'" class="error">
        <template v-if="fallbackUrl">
          Ce flux n’existe qu’en http, bloqué sur une page sécurisée.
          <a :href="fallbackUrl" target="_blank" rel="noopener noreferrer">
            Ouvrir le flux dans un nouvel onglet <AppIcon name="external" />
          </a>
        </template>
        <template v-else-if="state.failure?.reason === 'blocked'">
          Appuyez sur Lecture pour lancer la radio.
        </template>
        <template v-else>La radio ne répond pas. Réessayez plus tard.</template>
      </p>

      <div v-if="canPause || canPlay || showStop" class="buttons">
        <button
          v-if="canPause"
          type="button"
          class="play"
          aria-label="Pause"
          @click="player.pause()"
        >
          <AppIcon name="pause" />
        </button>
        <button v-else-if="canPlay" type="button" class="play" aria-label="Lecture" @click="onPlay">
          <AppIcon name="play" />
        </button>
        <button
          v-if="showStop"
          type="button"
          class="stop"
          aria-label="Arrêt"
          @click="player.stop()"
        >
          <AppIcon name="stop" />
        </button>
      </div>
    </div>
    <div
      id="volume-drawer"
      class="drawer"
      :class="{ open: drawer === 'volume' }"
      :inert="drawer !== 'volume'"
    >
      <div class="drawer-inner">
        <VolumeControl />
      </div>
    </div>
    <div
      id="sleep-drawer"
      class="drawer"
      :class="{ open: drawer === 'sleep' }"
      :inert="drawer !== 'sleep'"
    >
      <div class="drawer-inner">
        <SleepSettings v-if="canSleep" @started="closeDrawer" />
      </div>
    </div>
  </header>
</template>

<style scoped>
.player-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  margin: 0 auto;
  max-width: var(--content-width);
}

.player {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 0.5rem;
  padding: 0.75rem 1rem 1rem;
  border-radius: 0 0 1rem 1rem;
  background: var(--player-bg);
  color: var(--player-fg);
}

.top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

.panel-button {
  position: relative;
  font-size: 1.35rem;
}

.badge {
  position: absolute;
  top: 0.2rem;
  right: 0.2rem;
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: var(--player-title);
}

.panel-button.active {
  color: var(--player-title);
}

/* les barres glissent de sous le player */
.drawer {
  display: grid;
  grid-template-rows: 0fr;
  margin: 0 1rem;
  transition: grid-template-rows 0.25s ease;
}

.drawer.open {
  grid-template-rows: 1fr;
}

.drawer-inner {
  min-height: 0;
  max-height: 75dvh;
  overflow: hidden auto;
  overscroll-behavior: contain;
  visibility: hidden;
  border-radius: 0 0 0.8rem 0.8rem;
  background: color-mix(in oklch, var(--player-bg) 85%, black);
  color: var(--player-fg);
  transform: translateY(-100%);
  transition:
    transform 0.25s ease,
    visibility 0s 0.25s;
}

.open .drawer-inner {
  visibility: visible;
  transform: none;
  transition: transform 0.25s ease;
}

@media (prefers-reduced-motion: reduce) {
  .drawer,
  .drawer-inner {
    transition: none;
  }
}

.elapsed {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.sleep-button {
  font-size: 1rem;
}

.sleep-button.active,
.sleep-button.armed {
  color: var(--player-title);
}

.countdown {
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
}

.volume-button {
  margin-left: auto;
}

.status {
  margin: 0;
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
}

.title {
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--player-title);
  font-family: var(--player-font);
  font-size: var(--player-font-size);
  font-weight: 600;
  line-height: 1.2;
}

.title button {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.is-paused .title {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .is-paused .title {
    animation: none;
    opacity: 0.6;
  }
}

.error {
  margin: 0;
  font-size: 0.9rem;
}

.error a {
  color: inherit;
  white-space: nowrap;
}

.buttons {
  display: flex;
  gap: 0.75rem;
}

.buttons button {
  display: grid;
  flex: 1;
  place-items: center;
  height: 3rem;
  border: 0;
  border-radius: 999px;
  font-size: 1.5rem;
  cursor: pointer;
}

.play {
  background: var(--play-bg);
  color: var(--play-fg);
}

.stop {
  background: var(--stop-bg);
  color: var(--stop-fg);
}
</style>
