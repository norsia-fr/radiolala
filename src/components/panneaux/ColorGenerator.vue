<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import SegmentedChoice, { type Choice } from '@/components/ui/SegmentedChoice.vue'
import { generatePalette, HARMONIES, type Ambiance, type Harmony } from '@/theming/generator'
import { schemeOf } from '@/theming/appearance'
import { useAppearanceStore } from '@/stores/appearance'

const store = useAppearanceStore()
const { appearance } = storeToRefs(store)

const main = ref(appearance.value.radios[0] ?? '#0d6efd')
const harmony = ref<Harmony>('analogous')
const ambiance = ref<Ambiance>(schemeOf(appearance.value.colors.pageBg))

const HARMONY_LABELS: Record<Harmony, string> = {
  mono: 'Camaïeu',
  analogous: 'Voisines',
  complementary: 'Opposées',
  triadic: 'Trio',
}
const harmonies: Choice<Harmony>[] = HARMONIES.map((value) => ({
  value,
  label: HARMONY_LABELS[value],
}))
const ambiances: Choice<Ambiance>[] = [
  { value: 'dark', label: 'Sombre' },
  { value: 'light', label: 'Claire' },
]

const previews = computed(() => ({
  harmony: Object.fromEntries(
    HARMONIES.map((h) => [h, generatePalette(main.value, h, ambiance.value).radios]),
  ) as Record<Harmony, string[]>,
  ambiance: {
    dark: generatePalette(main.value, harmony.value, 'dark').colors,
    light: generatePalette(main.value, harmony.value, 'light').colors,
  },
}))

/** chaque réglage s'applique aussitôt aux couleurs actuelles ; après le premier, les radios
 * gardent leur place dans la palette */
let generated = false
watch([main, harmony, ambiance], ([color, h, a]) => {
  store.generate(generatePalette(color, h, a), generated)
  generated = true
})
</script>

<template>
  <div class="generator">
    <label class="main">
      <input v-model="main" type="color" />
      Couleur principale
    </label>
    <SegmentedChoice v-model="harmony" label="Harmonie" :choices="harmonies">
      <template #default="{ choice }">
        <span class="face">
          <span class="sequence">
            <i
              v-for="(color, i) in previews.harmony[choice.value]"
              :key="i"
              :style="{ backgroundColor: color }"
            ></i>
          </span>
          <small>{{ choice.label }}</small>
        </span>
      </template>
    </SegmentedChoice>
    <SegmentedChoice v-model="ambiance" label="Ambiance" :choices="ambiances">
      <template #default="{ choice }">
        <span class="face">
          <span
            class="ambiance"
            :style="{
              backgroundColor: previews.ambiance[choice.value].pageBg,
              borderColor: previews.ambiance[choice.value].playerBg,
              color: previews.ambiance[choice.value].playerTitle,
            }"
            >Aa</span
          >
          <small>{{ choice.label }}</small>
        </span>
      </template>
    </SegmentedChoice>
  </div>
</template>

<style scoped>
.main {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.9rem;
  cursor: pointer;
}

.main input {
  width: 2.5rem;
  height: 1.75rem;
}

.face {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

.face small {
  font-size: 0.75rem;
}

.sequence {
  display: flex;
  gap: 2px;
}

.sequence i {
  width: 0.55rem;
  height: 1.1rem;
  border-radius: 0.15rem;
}

.ambiance {
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 1.4rem;
  border: 3px solid;
  border-radius: 0.3rem;
  font-size: 0.75rem;
  font-weight: 700;
}
</style>
