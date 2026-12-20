<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { Shape } from '@/domain/appearance'
import { BUILTIN_STYLES } from '@/data/presets'
import { sameShape, useAppearanceStore } from '@/stores/appearance'
import PresetCard from './PresetCard.vue'
import { usePresetActions } from './presetActions'

const store = useAppearanceStore()
const { appearance } = storeToRefs(store)
const actions = usePresetActions({
  kind: 'styles',
  the: 'le style',
  label: 'Nom du style',
  saveMessage: 'Polices, tailles, arrondis, dégradés et espacements actuels.',
  removed: 'L’apparence actuelle ne change pas.',
})

const styles = computed(() => [
  ...BUILTIN_STYLES.map((s) => ({ ...s, id: undefined })),
  ...appearance.value.styles.map((s) => ({ ...s, key: s.id })),
])
const isCurrent = (shape: Shape) => sameShape(shape, appearance.value.shape)
const canSave = computed(() => !styles.value.some((s) => isCurrent(s.shape)))
/** les styles se montrent dans les couleurs actuelles */
const radios = computed(() => appearance.value.radios)
</script>

<template>
  <div class="styles-section">
    <ul class="grid" aria-label="Styles">
      <PresetCard
        v-for="style in styles"
        :key="style.key"
        :card-id="style.id ? `preset-${style.id}` : undefined"
        kind="Style"
        :name="style.name"
        :colors="appearance.colors"
        :shape="style.shape"
        :radios="radios"
        :current="isCurrent(style.shape)"
        :custom="style.id !== undefined"
        @choose="store.chooseStyle(style)"
        @rename="style.id && actions.rename({ id: style.id, name: style.name })"
        @remove="style.id && actions.remove({ id: style.id, name: style.name })"
      />
    </ul>
    <div class="buttons">
      <button type="button" class="text-button" @click="store.randomStyle()">
        <AppIcon name="dice" /> Au hasard
      </button>
      <Transition name="reveal">
        <button
          v-if="canSave"
          type="button"
          class="text-button"
          @click="actions.save(store.saveStyle)"
        >
          <AppIcon name="plus" /> Enregistrer ce style
        </button>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.75rem 0;
}

.text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
