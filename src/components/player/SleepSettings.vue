<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { FADE_RANGE, MINUTES_RANGE } from '@/domain/settings'
import { usePlayerStore } from '@/stores/player'
import { useSettingsStore } from '@/stores/settings'
import { formatClock, formatDuration } from '@/utils/format'
import { useNow } from '@/utils/useNow'
import PresetPicker from './PresetPicker.vue'

const emit = defineEmits<{ started: [] }>()

const player = usePlayerStore()
const { sleepEndsAt } = storeToRefs(player)
const { settings } = storeToRefs(useSettingsStore())
const now = useNow()

const minutes = ref(settings.value.sleepTimer.minutes)
const fadeSeconds = ref(settings.value.sleepTimer.fadeSeconds)

const remaining = computed(() =>
  sleepEndsAt.value === null ? 0 : (sleepEndsAt.value - now.value) / 1000,
)
const endsAt = computed(() => now.value + minutes.value * 60_000)
const fadeText = (seconds: number) => (seconds === 0 ? 'Aucun' : undefined)

const startButton = useTemplateRef<HTMLButtonElement>('startButton')

async function cancel() {
  player.cancelSleepTimer()
  await nextTick()
  startButton.value?.focus()
}

function start() {
  player.startSleepTimer(minutes.value, fadeSeconds.value)
  emit('started')
}
</script>

<template>
  <section class="sleep-settings" aria-labelledby="sleep-title">
    <h2 id="sleep-title">Arrêt programmé</h2>

    <template v-if="sleepEndsAt">
      <p class="summary">
        Arrêt à <strong>{{ formatClock(sleepEndsAt) }}</strong>, dans
        {{ formatDuration(remaining) }}
        <template v-if="settings.sleepTimer.fadeSeconds > 0">
          (fondu de {{ settings.sleepTimer.fadeSeconds }} s)
        </template>
      </p>
      <button type="button" class="text-button wide" @click="cancel">
        Annuler l’arrêt programmé
      </button>
    </template>

    <template v-else>
      <PresetPicker
        v-model="minutes"
        v-model:presets="settings.sleepTimer.presets"
        label="Durée"
        unit="min"
        :min="MINUTES_RANGE.min"
        :max="MINUTES_RANGE.max"
      />
      <PresetPicker
        v-model="fadeSeconds"
        v-model:presets="settings.sleepTimer.fadePresets"
        label="Fondu de fin"
        unit="s"
        :min="FADE_RANGE.min"
        :max="FADE_RANGE.max"
        :format="fadeText"
      />
      <p class="summary">
        Arrêt à <strong>{{ formatClock(endsAt) }}</strong>
      </p>
      <button ref="startButton" type="button" class="text-button primary wide" @click="start">
        Démarrer
      </button>
    </template>
  </section>
</template>

<style scoped>
.sleep-settings {
  display: grid;
  gap: 1rem;
  padding: 0.75rem 1rem 1rem;
}

h2 {
  margin: 0;
  font-size: 1rem;
}

.summary {
  margin: 0;
  text-align: center;
}

.summary strong {
  color: var(--player-title);
  font-size: 1.2rem;
  font-variant-numeric: tabular-nums;
}

.wide {
  width: 100%;
  padding-block: 0.6rem;
}
</style>
