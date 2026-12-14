<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { PRESETS_MAX } from '@/domain/settings'

const props = defineProps<{
  label: string
  unit: string
  min: number
  max: number
  /** libellé d'une valeur particulière (0 s → « Aucun ») */
  format?: (value: number) => string | undefined
}>()
const value = defineModel<number>({ required: true })
const presets = defineModel<number[]>('presets', { required: true })

const id = useId()
const editing = ref(false)
const text = (n: number) => props.format?.(n) ?? `${String(n)} ${props.unit}`

const canAdd = computed(
  () => !presets.value.includes(value.value) && presets.value.length < PRESETS_MAX,
)

function clamp(event: Event) {
  const n = Math.round(Number((event.target as HTMLInputElement).value))
  value.value = Number.isFinite(n) ? Math.min(props.max, Math.max(props.min, n)) : props.min
}

function add() {
  if (canAdd.value) presets.value = [...presets.value, value.value].sort((a, b) => a - b)
}

function remove(preset: number) {
  presets.value = presets.value.filter((p) => p !== preset)
}
</script>

<template>
  <fieldset class="preset-picker">
    <legend>{{ label }}</legend>
    <button
      type="button"
      class="icon-button edit"
      :aria-pressed="editing"
      :aria-label="editing ? `Terminer la modification (${label})` : `Modifier la liste (${label})`"
      :title="editing ? 'Terminer' : 'Modifier la liste'"
      @click="editing = !editing"
    >
      <AppIcon :name="editing ? 'check' : 'edit'" />
    </button>

    <ul class="chips">
      <li v-for="preset in presets" :key="preset">
        <button
          v-if="editing"
          type="button"
          class="chip removable"
          :aria-label="`Retirer ${text(preset)} de la liste`"
          @click="remove(preset)"
        >
          {{ text(preset) }} <AppIcon name="close" />
        </button>
        <button
          v-else
          type="button"
          class="chip"
          :aria-pressed="preset === value"
          @click="value = preset"
        >
          {{ text(preset) }}
        </button>
      </li>
    </ul>

    <div class="custom">
      <label :for="id">{{ editing ? 'Valeur à ajouter' : 'Autre' }}</label>
      <input
        :id="id"
        type="number"
        inputmode="numeric"
        :min="min"
        :max="max"
        :value="value"
        @change="clamp"
      />
      <span>{{ unit }}</span>
      <button
        v-if="editing && canAdd"
        type="button"
        class="text-button"
        :aria-label="`Ajouter ${text(value)} à la liste`"
        @click="add"
      >
        <AppIcon name="plus" /> Ajouter
      </button>
    </div>
  </fieldset>
</template>

<style scoped>
.preset-picker {
  position: relative;
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  padding: 0;
  margin-bottom: 0.4rem;
  font-weight: 600;
}

.edit {
  position: absolute;
  top: -0.35rem;
  right: 0;
  font-size: 1rem;
  opacity: 0.8;
}

.edit[aria-pressed='true'] {
  color: var(--player-title);
  opacity: 1;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0 0 0.5rem;
  padding: 0 2.25rem 0 0;
  list-style: none;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.7rem;
  border: 1px solid color-mix(in oklch, currentColor 45%, transparent);
  border-radius: 1rem;
  background: transparent;
  color: inherit;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.chip[aria-pressed='true'] {
  border-color: var(--player-title);
  background: var(--player-title);
  color: var(--player-bg);
  font-weight: 600;
}

.chip.removable {
  border-style: dashed;
}

.custom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
}

.custom input {
  width: 4.5rem;
}

.custom .text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
</style>
