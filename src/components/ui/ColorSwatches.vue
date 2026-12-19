<script setup lang="ts">
import { computed, useId } from 'vue'

/** couleurs de la palette en pastilles, plus une pastille « autre couleur » */
const props = defineProps<{ label: string; colors: readonly string[] }>()
const model = defineModel<string>({ required: true })
const name = useId()

const swatches = computed(() => [...new Set(props.colors.map((c) => c.toLowerCase()))])
const custom = computed(() => !swatches.value.includes(model.value.toLowerCase()))
</script>

<template>
  <fieldset class="swatches">
    <legend>{{ label }}</legend>
    <div class="choices">
      <label v-for="color in swatches" :key="color" class="swatch" :title="color">
        <input
          type="radio"
          class="visually-hidden"
          :name
          :value="color"
          :checked="model.toLowerCase() === color"
          :aria-label="`Couleur ${color}`"
          @change="model = color"
        />
        <span class="dot" :style="{ backgroundColor: color }"></span>
      </label>
      <label class="swatch other" :class="{ selected: custom }" title="Autre couleur">
        <input v-model="model" type="color" aria-label="Autre couleur" />
      </label>
    </div>
  </fieldset>
</template>

<style scoped>
.swatches {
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
  flex-wrap: wrap;
  gap: 0.5rem;
}

.swatch {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  cursor: pointer;
}

.dot,
.other input {
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.2);
}

.other input {
  padding: 0;
  border: 0;
  background: conic-gradient(red, yellow, lime, cyan, blue, magenta, red);
  cursor: pointer;
}

.other:not(.selected) input::-webkit-color-swatch {
  opacity: 0;
}

.other:not(.selected) input::-moz-color-swatch {
  opacity: 0;
}

.other input::-webkit-color-swatch-wrapper {
  padding: 0;
}

/* sélecteurs séparés : un navigateur ignore toute une liste dont il ne connaît pas un élément */
.other input::-webkit-color-swatch {
  border: 0;
  border-radius: 50%;
}

.other input::-moz-color-swatch {
  border: 0;
  border-radius: 50%;
}

.swatch:has(input:checked),
.swatch.selected {
  outline: 2px solid currentColor;
  outline-offset: -1px;
}

.swatch:has(input:focus-visible) {
  outline: 2px solid var(--player-title);
}
</style>
