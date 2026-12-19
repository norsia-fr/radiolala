<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ label: string; min: number; max: number; unit: string }>()
const model = defineModel<number>({ required: true })
const id = useId()
</script>

<template>
  <div class="range-setting">
    <label :for="id">{{ label }}</label>
    <output :for="id">{{ model }} {{ unit }}</output>
    <input :id v-model.number="model" type="range" :min :max step="1" />
  </div>
</template>

<style scoped>
.range-setting {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.3rem 1rem;
  margin: 0.7rem 0;
  font-size: 0.9rem;
}

output {
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
}

input {
  grid-column: 1 / -1;
  width: 100%;
  margin: 0;
  accent-color: var(--player-title);
}
</style>
