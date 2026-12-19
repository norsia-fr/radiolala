<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, ref, watch, watchEffect } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useAppStore } from '@/stores/app'
import { useAppearanceStore } from '@/stores/appearance'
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
const { appearance } = storeToRefs(useAppearanceStore())
const now = useNow()

const status = computed(() => state.value.status)
// Chaque bouton n'apparaît que s'il a un effet : Pause pour un fichier en lecture, Lecture à
// l'arrêt, en pause, après une erreur ou pendant le fondu d'arrêt (pour l'annuler), Arrêt dès
// qu'un son sort ou va sortir. Pendant le fondu, c'est le texte « Arrêt… » qui coupe tout de suite.
const canPause = computed(() => status.value === 'playing' && !state.value.live)
const canPlay = computed(
  () => nowPlaying.value !== null && ['idle', 'paused', 'error', 'stopping'].includes(status.value),
)
const showStop = computed(() => isActive.value || status.value === 'paused')
const hasButtons = computed(() => canPause.value || canPlay.value || showStop.value)
/** boutons en bas d'écran (au pouce) : la page leur réserve la place */
const buttonsAtBottom = computed(() => appearance.value.shape.player.buttonsAtBottom)
watchEffect(() => {
  document.documentElement.classList.toggle(
    'bottom-buttons',
    buttonsAtBottom.value && hasButtons.value,
  )
})

/** état annoncé aux lecteurs d'écran */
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
/** affiché seulement s'il apprend quelque chose : en écoute, en pause ou à l'arrêt, les boutons
 * et le titre suffisent */
const showLabel = computed(() => {
  if (status.value === 'playing') return state.value.buffering
  if (status.value === 'paused') return false
  return !(status.value === 'idle' && nowPlaying.value)
})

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
        <div class="center">
          <p class="status">
            <span role="status" :class="{ 'visually-hidden': !showLabel || status === 'stopping' }">
              {{ stateLabel }}
            </span>
          </p>
          <button
            v-if="status === 'stopping'"
            type="button"
            class="stopping"
            aria-label="Arrêter tout de suite"
            title="Arrêter tout de suite"
            @click="player.stop(0)"
          >
            {{ stateLabel }}
          </button>
          <button
            v-if="sleepEndsAt"
            id="sleep-button"
            type="button"
            class="icon-button countdown"
            :class="{ active: drawer === 'sleep' }"
            :aria-label="`Arrêt programmé à ${formatClock(sleepEndsAt)}`"
            aria-controls="sleep-drawer"
            :aria-expanded="drawer === 'sleep'"
            @click="toggleDrawer('sleep')"
          >
            <AppIcon name="hourglass" />
            <span aria-hidden="true">{{ formatDuration(sleepRemaining) }}</span>
          </button>
        </div>
        <div class="right">
          <button
            v-if="canSleep && !sleepEndsAt"
            id="sleep-button"
            type="button"
            class="icon-button panel-button sleep-button"
            :class="{ active: drawer === 'sleep' }"
            aria-label="Arrêt programmé"
            title="Arrêt programmé"
            aria-controls="sleep-drawer"
            :aria-expanded="drawer === 'sleep'"
            @click="toggleDrawer('sleep')"
          >
            <AppIcon name="hourglass" />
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
      </div>

      <h1 class="title" :class="{ 'above-buttons': hasButtons && !buttonsAtBottom }">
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

      <div v-if="hasButtons" class="buttons" :class="{ bottom: buttonsAtBottom }">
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
  border-radius: 0 0 var(--player-radius) var(--player-radius);
  background: var(--player-bg) var(--player-gradient);
  color: var(--player-fg);
}

.top {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 0.5rem;
}

.top > .panel-button {
  justify-self: start;
}

.center {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.25rem 0.75rem;
  text-align: center;
}

.right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem;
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
  border-radius: 0 0 calc(var(--player-radius) * 0.8) calc(var(--player-radius) * 0.8);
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

.sleep-button.active {
  color: var(--player-title);
}

.countdown {
  gap: 0.4rem;
  color: var(--player-title);
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}

.countdown.active {
  background: color-mix(in oklch, currentColor 15%, transparent);
}

/* le sablier se retourne de temps en temps */
.countdown :deep(svg) {
  animation: flip 12s ease-in-out infinite;
}

@keyframes flip {
  0%,
  45% {
    transform: rotate(0);
  }
  50%,
  95% {
    transform: rotate(180deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .countdown :deep(svg) {
    animation: none;
  }
}

.status {
  margin: 0;
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
}

.stopping {
  padding: 0.25rem 0.75rem;
  border: 1px solid color-mix(in oklch, currentColor 40%, transparent);
  border-radius: 999px;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 0.9rem;
  cursor: pointer;
}

.stopping:hover {
  background: color-mix(in oklch, currentColor 15%, transparent);
}

.title {
  /* --title-gap-above et --title-gap remplacent l'espacement normal de la grille */
  margin: calc(var(--title-gap-above) - 0.5rem) 0 0;
  overflow-wrap: anywhere;
  text-align: center;
  color: var(--player-title);
  font-family: var(--player-font);
  font-size: var(--player-font-size);
  font-weight: var(--player-weight);
  line-height: 1.2;
}

.title.above-buttons {
  margin-bottom: calc(var(--title-gap) - 0.5rem);
}

.title button {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: center;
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

.buttons.bottom {
  position: fixed;
  inset-inline: 0;
  bottom: 0;
  z-index: 11;
  margin: 0 auto;
  padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
  max-width: var(--content-width);
  border-radius: var(--player-radius) var(--player-radius) 0 0;
  background: var(--player-bg) var(--player-gradient);
  box-shadow: 0 -0.25rem 1rem rgb(0 0 0 / 0.3);
}

.buttons button {
  display: grid;
  flex: 1;
  place-items: center;
  height: var(--button-height);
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
