<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import SegmentedChoice, { type Choice } from '@/components/ui/SegmentedChoice.vue'
import ToggleChoice from '@/components/ui/ToggleChoice.vue'
import type { UiColors } from '@/domain/appearance'
import { hasNameColors, type PaletteOrder } from '@/domain/paletteOps'
import { contrastIssues } from '@/theming/generator'
import { BUILTIN_PALETTES } from '@/data/presets'
import { sameColors, useAppearanceStore } from '@/stores/appearance'
import { useLibraryStore } from '@/stores/library'
import { useUiStore, type ColorsTool } from '@/stores/ui'
import ColorGenerator from './ColorGenerator.vue'
import PresetCard from './PresetCard.vue'
import { usePresetActions } from './presetActions'

const store = useAppearanceStore()
const { appearance } = storeToRefs(store)
const { activePlaylist } = storeToRefs(useLibraryStore())
const { colorsTool: tool } = storeToRefs(useUiStore())
const tools: { value: ColorsTool; label: string }[] = [
  { value: 'create', label: 'Créer' },
  { value: 'edit', label: 'Retoucher' },
]
const actions = usePresetActions({
  kind: 'palettes',
  the: 'la palette',
  label: 'Nom de la palette',
  saveMessage: 'Couleurs de l’interface et couleurs actuelles des radios.',
  removed: 'Les couleurs actuelles ne changent pas.',
})

/** changer l'ordre recolore aussitôt la liste */
const order = computed({
  get: () => appearance.value.radioOrder,
  set: (value: PaletteOrder) => {
    store.setRadioOrder(value)
  },
})
const orders: Choice<PaletteOrder>[] = [
  { value: 'forward', label: 'Dans l’ordre' },
  { value: 'reverse', label: 'Dans l’ordre inverse' },
  { value: 'random', label: 'Au hasard' },
]
/** l'ordre dessiné avec un dégradé : on voit tout de suite le sens */
const SAMPLE = ['#ff5722', '#ff7f50', '#ffa726', '#ffd54f', '#ffeb3b']
const SAMPLES: Record<PaletteOrder, number[]> = {
  forward: [0, 1, 2, 3, 4],
  reverse: [4, 3, 2, 1, 0],
  random: [2, 0, 4, 1, 3],
}

const COLORS: { key: keyof UiColors; label: string }[] = [
  { key: 'pageBg', label: 'Fond de la page' },
  { key: 'playerBg', label: 'Fond du player' },
  { key: 'playerFg', label: 'Boutons et textes du player' },
  { key: 'playerTitle', label: 'Titre et accents' },
  { key: 'playBg', label: 'Bouton Lecture' },
  { key: 'playFg', label: 'Icône Lecture' },
  { key: 'stopBg', label: 'Bouton Arrêt' },
  { key: 'stopFg', label: 'Icône Arrêt' },
]

const palettes = computed(() => [
  ...BUILTIN_PALETTES.map((p) => ({ ...p, id: undefined })),
  ...appearance.value.palettes.map((p) => ({ ...p, key: p.id })),
])
const isCurrent = (palette: { colors: UiColors; radios: readonly string[] }) =>
  sameColors(palette.colors, appearance.value.colors) &&
  palette.radios.join() === appearance.value.radios.join()
/** enregistrer n'a de sens que si ces couleurs ne forment pas déjà une palette */
const canSave = computed(() => !palettes.value.some((p) => isCurrent(p)))
const canResetNames = computed(() => hasNameColors(activePlaylist.value))
const fill = ref(activePlaylist.value.items[0]?.color ?? '#0d6efd')
const issues = computed(() => contrastIssues(appearance.value.colors))
</script>

<template>
  <div class="colors-section">
    <ul class="grid" aria-label="Palettes">
      <PresetCard
        v-for="palette in palettes"
        :key="palette.key"
        :card-id="palette.id ? `preset-${palette.id}` : undefined"
        kind="Couleurs"
        :name="palette.name"
        :colors="palette.colors"
        :shape="appearance.shape"
        :radios="palette.radios"
        :current="isCurrent(palette)"
        :custom="palette.id !== undefined"
        @choose="store.choosePalette(palette)"
        @rename="palette.id && actions.rename({ id: palette.id, name: palette.name })"
        @remove="palette.id && actions.remove({ id: palette.id, name: palette.name })"
      />
    </ul>
    <div class="buttons">
      <button type="button" class="text-button" @click="store.randomColors()">
        <AppIcon name="dice" /> Au hasard
      </button>
      <Transition name="reveal">
        <button
          v-if="canSave"
          type="button"
          class="text-button"
          @click="actions.save(store.savePalette)"
        >
          <AppIcon name="plus" /> Enregistrer ces couleurs
        </button>
      </Transition>
    </div>

    <ToggleChoice v-model="tool" label="Personnaliser les couleurs" :choices="tools" small />

    <Transition name="reveal" mode="out-in">
      <ColorGenerator v-if="tool === 'create'" />

      <div v-else-if="tool === 'edit'">
        <h4>Interface</h4>
        <div class="pickers">
          <label v-for="c in COLORS" :key="c.key" class="color">
            <input
              type="color"
              :value="appearance.colors[c.key]"
              @input="store.setUiColor(c.key, ($event.target as HTMLInputElement).value)"
            />
            {{ c.label }}
          </label>
        </div>
        <ul v-if="issues.length" class="issues" aria-label="Couleurs peu lisibles">
          <li v-for="issue in issues" :key="issue.label">
            <AppIcon name="warning" /> Peu lisible : {{ issue.label.toLowerCase() }}
          </li>
        </ul>

        <h4>Radios</h4>
        <fieldset class="radios">
          <legend>Couleurs de la palette</legend>
          <input
            v-for="(color, i) in appearance.radios"
            :key="i"
            type="color"
            :value="color"
            :aria-label="`Couleur de radio ${i + 1}`"
            @input="store.setRadioColor(i, ($event.target as HTMLInputElement).value)"
          />
        </fieldset>
        <SegmentedChoice v-model="order" label="Ordre des couleurs des radios" :choices="orders">
          <template #default="{ choice }">
            <span class="sequence">
              <i
                v-for="i in SAMPLES[choice.value]"
                :key="i"
                :style="{ backgroundColor: SAMPLE[i] }"
              ></i>
            </span>
          </template>
        </SegmentedChoice>
        <Transition name="reveal">
          <button
            v-if="order === 'random'"
            type="button"
            class="text-button"
            @click="store.setRadioOrder('random')"
          >
            <AppIcon name="dice" /> Mélanger à nouveau
          </button>
        </Transition>
        <div class="fill">
          <input v-model="fill" type="color" aria-label="Couleur pour toutes les radios" />
          <button type="button" class="text-button" @click="store.fillList(fill)">
            Même couleur pour toutes
          </button>
        </div>
        <button
          v-if="canResetNames"
          type="button"
          class="text-button"
          @click="store.autoNameColors()"
        >
          Noms en couleur automatique
        </button>
      </div>
    </Transition>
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

.buttons,
.fill {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0.75rem 0;
}

.text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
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

h4 {
  margin: 1rem 0 0.5rem;
  font-size: 0.85rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.75;
}

.pickers {
  display: grid;
  gap: 0.4rem;
}

.color {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.9rem;
  cursor: pointer;
}

.color input,
.radios input {
  width: 2.5rem;
  height: 1.75rem;
}

.issues {
  margin: 0.6rem 0 0;
  padding: 0;
  list-style: none;
  color: var(--warning-fg);
  font-size: 0.85rem;
}

.issues li {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.radios {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0.75rem 0 0;
  padding: 0;
  border: 0;
}

.radios legend {
  margin-bottom: 0.35rem;
  padding: 0;
  font-size: 0.9rem;
}
</style>
