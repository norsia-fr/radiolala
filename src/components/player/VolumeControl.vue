<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { usePlayerStore } from '@/stores/player'
import { useSettingsStore } from '@/stores/settings'

const player = usePlayerStore()
const { currentRadio, preview, volumeLocked } = storeToRefs(player)
const { settings } = storeToRefs(useSettingsStore())

const percent = computed(() => Math.round(settings.value.volume * 100))

function onInput(event: Event) {
  player.setVolume(Number((event.target as HTMLInputElement).value) / 100)
}
</script>

<template>
  <div class="volume">
    <AppIcon :name="percent === 0 ? 'mute' : 'volume'" />
    <input
      type="range"
      min="0"
      max="100"
      step="5"
      :value="percent"
      aria-label="Volume"
      :aria-valuetext="`${percent} %`"
      @input="onInput"
    />
    <span class="value" aria-hidden="true">{{ percent }}</span>
    <button
      v-if="currentRadio && !preview"
      type="button"
      class="icon-button"
      :aria-pressed="volumeLocked"
      :title="
        volumeLocked
          ? 'Volume mémorisé pour cette radio (cliquer pour oublier)'
          : 'Mémoriser ce volume pour cette radio'
      "
      @click="player.toggleVolumeLock()"
    >
      <AppIcon :name="volumeLocked ? 'lock' : 'unlock'" />
    </button>
  </div>
</template>

<style scoped>
.volume {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

input {
  width: clamp(5rem, 20vw, 9rem);
  accent-color: var(--player-title);
}

.value {
  min-width: 2ch;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

[aria-pressed='true'] {
  color: var(--player-title);
}
</style>
