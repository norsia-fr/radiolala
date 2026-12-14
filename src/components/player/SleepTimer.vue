<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { usePlayerStore } from '@/stores/player'
import { useSettingsStore } from '@/stores/settings'
import { formatClock, formatDuration } from '@/utils/format'
import { useNow } from '@/utils/useNow'

const player = usePlayerStore()
const { sleepEndsAt } = storeToRefs(player)
const { settings } = storeToRefs(useSettingsStore())
const now = useNow()

const minutes = ref(settings.value.sleepTimer.minutes)
const fadeSeconds = ref(settings.value.sleepTimer.fadeSeconds)

const clampInt = (value: number, min: number, max: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min

const validMinutes = computed(() => clampInt(minutes.value, 1, 180))
const remaining = computed(() =>
  sleepEndsAt.value === null ? 0 : (sleepEndsAt.value - now.value) / 1000,
)

function start(value: number) {
  minutes.value = clampInt(value, 1, 180)
  player.startSleepTimer(minutes.value)
}

function commitFade() {
  fadeSeconds.value = clampInt(fadeSeconds.value, 0, 60)
  settings.value.sleepTimer.fadeSeconds = fadeSeconds.value
}

const canAddPreset = computed(
  () =>
    !settings.value.sleepTimer.presets.includes(validMinutes.value) &&
    settings.value.sleepTimer.presets.length < 12,
)

function addPreset() {
  const presets = settings.value.sleepTimer.presets
  if (presets.includes(validMinutes.value) || presets.length >= 12) return
  settings.value.sleepTimer.presets = [...presets, validMinutes.value].sort((a, b) => a - b)
}

function removePreset(value: number) {
  settings.value.sleepTimer.presets = settings.value.sleepTimer.presets.filter((p) => p !== value)
}
</script>

<template>
  <div class="sleep-timer">
    <button
      type="button"
      class="icon-button"
      popovertarget="sleep-timer-panel"
      :title="sleepEndsAt ? `Arrêt prévu à ${formatClock(sleepEndsAt)}` : 'Minuteur d’arrêt'"
      :aria-pressed="sleepEndsAt !== null"
    >
      <AppIcon name="hourglass" />
      <span v-if="sleepEndsAt" class="countdown">{{ formatDuration(remaining) }}</span>
    </button>

    <div id="sleep-timer-panel" popover class="panel">
      <h2>Minuteur d’arrêt</h2>

      <template v-if="sleepEndsAt">
        <p>
          Arrêt prévu à <strong>{{ formatClock(sleepEndsAt) }}</strong> (dans
          {{ formatDuration(remaining) }})
        </p>
        <button type="button" class="text-button" @click="player.cancelSleepTimer()">
          Annuler le minuteur
        </button>
      </template>

      <ul class="presets" aria-label="Durées préréglées">
        <li v-for="preset in settings.sleepTimer.presets" :key="preset">
          <button type="button" class="text-button" @click="start(preset)">{{ preset }} min</button>
          <button
            type="button"
            class="icon-button remove"
            :aria-label="`Retirer le préréglage ${preset} min`"
            @click="removePreset(preset)"
          >
            <AppIcon name="close" />
          </button>
        </li>
      </ul>

      <form @submit.prevent="start(minutes)">
        <label>
          Durée (minutes)
          <input v-model.number="minutes" type="number" min="1" max="180" required />
        </label>
        <button type="submit" class="text-button">Démarrer</button>
        <button
          v-if="canAddPreset"
          type="button"
          class="icon-button"
          aria-label="Ajouter cette durée aux préréglages"
          title="Ajouter aux préréglages"
          @click="addPreset"
        >
          <AppIcon name="plus" />
        </button>
      </form>
      <p class="hint">
        Arrêt à {{ formatClock(now + validMinutes * 60_000) }} si démarré maintenant
      </p>

      <label>
        Fondu de fin (secondes)
        <input v-model.number="fadeSeconds" type="number" min="0" max="60" @change="commitFade" />
      </label>
    </div>
  </div>
</template>

<style scoped>
.countdown {
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
}

.panel {
  inset: auto;
  top: 4.5rem;
  right: 0.75rem;
  left: auto;
  width: min(22rem, calc(100vw - 1.5rem));
  padding: 1rem;
  border: 1px solid color-mix(in oklch, var(--player-fg) 40%, transparent);
  border-radius: 0.75rem;
  background: var(--panel-bg);
  color: var(--panel-fg);
}

h2 {
  margin: 0 0 0.75rem;
  font-size: 1.1rem;
}

.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0.75rem 0;
  padding: 0;
  list-style: none;
}

.presets li {
  display: flex;
  align-items: center;
}

.remove {
  font-size: 0.75rem;
  opacity: 0.6;
}

form,
label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

input[type='number'] {
  width: 5rem;
}

.hint {
  margin: 0.4rem 0 0.9rem;
  font-size: 0.85rem;
  opacity: 0.75;
}
</style>
