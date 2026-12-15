<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import SegmentedChoice, { type Choice } from '@/components/ui/SegmentedChoice.vue'
import type { CustomPalette } from '@/domain/appearance'
import { hasNameColors, type PaletteOrder } from '@/domain/paletteOps'
import { BUILTIN_PALETTES } from '@/data/themes'
import { useAppearanceStore } from '@/stores/appearance'
import { useDialogsStore } from '@/stores/dialogs'
import { useLibraryStore } from '@/stores/library'
import { randomPalette } from '@/theming/random'

const store = useAppearanceStore()
const { appearance } = storeToRefs(store)
const { activePlaylist } = storeToRefs(useLibraryStore())
const dialogs = useDialogsStore()

const order = ref<PaletteOrder>('forward')
const orders: Choice<PaletteOrder>[] = [
  { value: 'forward', label: 'Dans l’ordre' },
  { value: 'reverse', label: 'Dans l’ordre inverse' },
  { value: 'random', label: 'Au hasard' },
]
/** l'ordre dessiné avec un dégradé de couleurs : on voit tout de suite le sens */
const SAMPLE = BUILTIN_PALETTES[0]?.colors ?? []
const SAMPLES: Record<PaletteOrder, number[]> = {
  forward: [0, 1, 2, 3, 4],
  reverse: [4, 3, 2, 1, 0],
  random: [2, 0, 4, 1, 3],
}

const palettes = computed(() => [...BUILTIN_PALETTES, ...appearance.value.palettes])
const sameColors = (a: readonly string[], b: readonly string[]) => a.join() === b.join()
const canSave = computed(() => {
  const current = store.currentPalette()
  return !palettes.value.some((p) => sameColors(p.colors, current))
})
const canResetNames = computed(() => hasNameColors(activePlaylist.value))

const fill = ref(activePlaylist.value.items[0]?.color ?? '#0d6efd')
const editing = ref<string | null>(null)

async function save() {
  const name = await dialogs.prompt({
    title: 'Enregistrer la palette',
    message: 'Les couleurs actuelles des radios, dans l’ordre de la liste.',
    label: 'Nom de la palette',
    confirmLabel: 'Enregistrer',
    maxLength: 60,
  })
  if (!name) return
  const palette = store.savePalette(name)
  await nextTick()
  document.getElementById(`palette-${palette.id}`)?.focus()
}

async function remove(palette: CustomPalette) {
  const ok = await dialogs.confirm({
    title: 'Supprimer la palette',
    message: `La palette « ${palette.name} » sera supprimée. Les couleurs des radios ne changent pas.`,
    confirmLabel: 'Supprimer',
    danger: true,
  })
  if (ok) store.remove('palettes', palette.id)
}

/** un nom vide est refusé : l'ancien reste */
function rename(palette: CustomPalette, event: Event) {
  const input = event.target as HTMLInputElement
  const name = input.value.trim()
  if (name) store.rename('palettes', palette.id, name)
  else input.value = palette.name
}

async function toggleEdit(palette: CustomPalette) {
  editing.value = editing.value === palette.id ? null : palette.id
  if (!editing.value) return
  await nextTick()
  document.getElementById(`palette-name-${palette.id}`)?.focus()
}
</script>

<template>
  <div class="list-colors">
    <SegmentedChoice v-model="order" label="Ordre d’application" :choices="orders">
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

    <ul class="palettes" aria-label="Palettes">
      <li v-for="palette in palettes" :key="'id' in palette ? palette.id : palette.key">
        <button
          :id="'id' in palette ? `palette-${palette.id}` : undefined"
          type="button"
          class="palette"
          :aria-label="`Appliquer la palette ${palette.name}`"
          @click="store.applyListPalette(palette.name, palette.colors, order)"
        >
          <span class="stripes" aria-hidden="true">
            <i
              v-for="(color, i) in palette.colors"
              :key="i"
              :style="{ backgroundColor: color }"
            ></i>
          </span>
          <span class="name">{{ palette.name }}</span>
        </button>
        <template v-if="'id' in palette">
          <button
            type="button"
            class="icon-button"
            :aria-label="`Modifier la palette ${palette.name}`"
            :aria-expanded="editing === palette.id"
            title="Modifier"
            @click="toggleEdit(palette)"
          >
            <AppIcon :name="editing === palette.id ? 'check' : 'edit'" />
          </button>
          <button
            type="button"
            class="icon-button"
            :aria-label="`Supprimer la palette ${palette.name}`"
            title="Supprimer"
            @click="remove(palette)"
          >
            <AppIcon name="trash" />
          </button>
          <div v-if="editing === palette.id" class="editor">
            <label class="field">
              Nom
              <input
                :id="`palette-name-${palette.id}`"
                :value="palette.name"
                type="text"
                maxlength="60"
                @change="rename(palette, $event)"
              />
            </label>
            <div class="editor-colors">
              <label v-for="(_, i) in palette.colors" :key="i">
                <span class="visually-hidden">Couleur {{ i + 1 }}</span>
                <input v-model="palette.colors[i]" type="color" />
              </label>
            </div>
          </div>
        </template>
      </li>
    </ul>

    <div class="buttons">
      <button
        type="button"
        class="text-button"
        @click="store.applyListPalette('au hasard', randomPalette(), order)"
      >
        <AppIcon name="dice" /> Au hasard
      </button>
      <button v-if="canSave" type="button" class="text-button" @click="save">
        <AppIcon name="plus" /> Enregistrer les couleurs actuelles
      </button>
    </div>

    <div class="fill">
      <input v-model="fill" type="color" aria-label="Couleur pour toutes les radios" />
      <button type="button" class="text-button" @click="store.fillList(fill)">
        Même couleur pour toutes
      </button>
    </div>
    <button v-if="canResetNames" type="button" class="text-button" @click="store.autoNameColors()">
      Noms en couleur automatique
    </button>
  </div>
</template>

<style scoped>
.sequence {
  display: flex;
  gap: 2px;
}

.sequence i {
  width: 0.55rem;
  height: 1.1rem;
  border-radius: 0.15rem;
}

.palettes {
  display: grid;
  gap: 0.35rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
}

li {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 0.15rem;
}

.palette {
  display: grid;
  grid-template-columns: 7.5rem 1fr;
  align-items: center;
  gap: 0.6rem;
  grid-column: 1;
  padding: 0.3rem;
  border: 0;
  border-radius: 0.45rem;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.palette:hover {
  background: color-mix(in oklch, currentColor 12%, transparent);
}

.stripes {
  display: flex;
  height: 1.5rem;
  overflow: hidden;
  border-radius: 0.35rem;
}

.stripes i {
  flex: 1;
}

.name {
  overflow: hidden;
  font-size: 0.9rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.editor {
  grid-column: 1 / -1;
  padding: 0.5rem;
  border-radius: 0.45rem;
  background: color-mix(in oklch, currentColor 8%, transparent);
}

.editor .field {
  margin-bottom: 0.5rem;
}

.editor-colors {
  display: flex;
  gap: 0.4rem;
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
</style>
