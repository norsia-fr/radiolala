<script setup lang="ts" generic="T extends string">
import AppIcon, { type IconName } from './AppIcon.vue'

/** gros boutons de choix : un choix ouvre ses options, un second clic les referme */
defineProps<{
  label: string
  choices: { value: T; label: string; icon?: IconName }[]
  /** second niveau de choix : plus discret */
  small?: boolean
}>()
const model = defineModel<T | null>({ required: true })
</script>

<template>
  <div class="toggle-choice" :class="{ small }" role="group" :aria-label="label">
    <button
      v-for="choice in choices"
      :key="choice.value"
      type="button"
      :aria-pressed="model === choice.value"
      @click="model = model === choice.value ? null : choice.value"
    >
      <AppIcon v-if="choice.icon" :name="choice.icon" /> {{ choice.label }}
    </button>
  </div>
</template>

<style scoped>
.toggle-choice {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 0.5rem;
  margin: 0.75rem 0;
}

button {
  display: flex;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  gap: 0.2rem;
  min-height: 2.75rem;
  padding: 0.45rem 0.4rem;
  border: 2px solid color-mix(in oklch, currentColor 18%, transparent);
  border-radius: 0.55rem;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition:
    background-color 0.15s,
    border-color 0.15s;
}

button > :deep(svg) {
  width: 1.3em;
  height: 1.3em;
}

.small {
  margin-top: -0.25rem;
}

.small button {
  flex-direction: row;
  min-height: 2.2rem;
  border-width: 1px;
  font-size: 0.92rem;
}

.small button[aria-pressed='true'] {
  box-shadow: inset 0 0 0 1px var(--player-title);
}

button:hover {
  background: color-mix(in oklch, currentColor 12%, transparent);
}

button[aria-pressed='true'] {
  border-color: var(--player-title);
  background: color-mix(in oklch, var(--player-title) 18%, transparent);
}

button:focus-visible {
  outline: 2px solid var(--player-title);
  outline-offset: 2px;
}
</style>
