<script setup lang="ts" generic="T extends string | number">
import { useId } from 'vue'

export interface Choice<V> {
  value: V
  label: string
}

defineProps<{
  label: string
  choices: Choice<T>[]
  /** grille (polices) plutôt qu'une rangée de segments */
  grid?: boolean
}>()
const model = defineModel<T>({ required: true })
const name = useId()

defineSlots<{ default?: (props: { choice: Choice<T>; selected: boolean }) => unknown }>()
</script>

<template>
  <fieldset class="segmented" :class="{ grid }">
    <legend>{{ label }}</legend>
    <div class="choices">
      <label v-for="choice in choices" :key="choice.value" class="choice" :title="choice.label">
        <input v-model="model" type="radio" :name :value="choice.value" class="visually-hidden" />
        <span class="face">
          <slot :choice :selected="model === choice.value">{{ choice.label }}</slot>
        </span>
        <span v-if="$slots.default" class="visually-hidden">{{ choice.label }}</span>
      </label>
    </div>
  </fieldset>
</template>

<style scoped>
.segmented {
  margin: 0.6rem 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

legend {
  margin-bottom: 0.35rem;
  padding: 0;
  font-size: 0.9rem;
}

.choices {
  display: flex;
  gap: 2px;
  padding: 2px;
  border-radius: 0.55rem;
  background: color-mix(in oklch, currentColor 12%, transparent);
}

.grid .choices {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6.5rem, 1fr));
  gap: 0.35rem;
  padding: 0;
  background: none;
}

.choice {
  flex: 1;
  min-width: 0;
}

.face {
  display: grid;
  place-items: center;
  height: 100%;
  min-height: 2.4rem;
  padding: 0.3rem;
  border: 2px solid transparent;
  border-radius: 0.45rem;
  cursor: pointer;
  transition:
    background-color 0.15s,
    border-color 0.15s;
}

.grid .face {
  border-color: color-mix(in oklch, currentColor 18%, transparent);
}

.face:hover {
  background: color-mix(in oklch, currentColor 12%, transparent);
}

input:checked + .face {
  border-color: var(--player-title);
  background: color-mix(in oklch, var(--player-title) 18%, transparent);
}

input:focus-visible + .face {
  outline: 2px solid var(--player-title);
  outline-offset: 2px;
}
</style>
