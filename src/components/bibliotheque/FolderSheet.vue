<script setup lang="ts">
import { storeToRefs } from 'pinia'
import * as v from 'valibot'
import { computed, ref, useTemplateRef } from 'vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ColorSwatches from '@/components/ui/ColorSwatches.vue'
import SegmentedChoice from '@/components/ui/SegmentedChoice.vue'
import { cleanText, cloneData, nameSchema, type Id } from '@/domain/common'
import { keepVolumes, libraryKey, locate, moveItem, removeItem } from '@/domain/libraryOps'
import { colorFolderRadios, folderPalette } from '@/domain/paletteOps'
import { useAppearanceStore } from '@/stores/appearance'
import { useLibraryStore } from '@/stores/library'
import { useNoticesStore } from '@/stores/notices'
import { readableTextColor } from '@/utils/color'

const props = defineProps<{ folderId: Id }>()
const emit = defineEmits<{ close: [] }>()

const { library } = storeToRefs(useLibraryStore())
const { appearance } = storeToRefs(useAppearanceStore())
const notices = useNoticesStore()
const dialog = useTemplateRef<{ close: () => void }>('dialog')

const found = computed(() => locate(library.value, props.folderId))
const folder = computed(() => (found.value?.item.kind === 'folder' ? found.value.item : undefined))
const count = computed(() => folder.value?.radios.length ?? 0)
const radiosLabel = computed(() => `${String(count.value)} radio${count.value > 1 ? 's' : ''}`)

/* ---- Annuler les changements : la bibliothèque telle qu'à l'ouverture de la fiche ---- */

const initial = cloneData(library.value)
const initialKey = libraryKey(initial)
const changed = computed(() => libraryKey(library.value) !== initialKey)

function revert() {
  library.value = keepVolumes(cloneData(initial), library.value)
  renaming.value = false
  customChosen.value = false
}

/* ---- Nom, playlist, description ---- */

const renaming = ref(false)
const draft = ref('')
const vFocus = {
  mounted: (el: HTMLElement) => {
    el.focus()
  },
}

function startRename() {
  draft.value = folder.value?.name ?? ''
  renaming.value = true
}

function saveName() {
  const name = v.safeParse(nameSchema(120), draft.value)
  if (name.success && folder.value) folder.value.name = name.output
  renaming.value = false
}

const playlistId = computed({
  get: () => found.value?.playlist.id ?? '',
  set: (id: Id) => {
    moveItem(library.value, props.folderId, { playlistId: id, folderId: null, beforeId: null })
  },
})

function saveDescription(event: Event) {
  const f = folder.value
  if (!f) return
  const text = cleanText((event.target as HTMLTextAreaElement).value)
    .trim()
    .slice(0, 1000)
  if (text) f.description = text
  else delete f.description
}

/* ---- Couleurs ---- */

const color = computed({
  get: () => folder.value?.color ?? '#000000',
  set: (value: string) => {
    if (folder.value) folder.value.color = value
  },
})

const customName = computed({
  get: () => folder.value?.nameColor !== undefined,
  set: (on: boolean) => {
    const f = folder.value
    if (!f) return
    if (on) f.nameColor = readableTextColor(f.color)
    else delete f.nameColor
  },
})

const nameColor = computed({
  get: () => folder.value?.nameColor ?? '#ffffff',
  set: (value: string) => {
    if (folder.value) folder.value.nameColor = value
  },
})

/* ---- Couleurs des radios du dossier : le choix actif se lit sur leurs couleurs ---- */

type RadiosMode = 'palette' | 'folder' | 'custom'

const expectedPalette = computed(() =>
  folder.value
    ? folderPalette(folder.value, appearance.value.radios, appearance.value.radioOrder)
    : [],
)
/** aperçu des couleurs que prendraient les radios (le hasard est retiré à chaque clic) */
const palettePreview = computed(() => expectedPalette.value.slice(0, 8))

function followsPalette(colors: readonly string[]): boolean {
  if (appearance.value.radioOrder !== 'random') {
    return colors.every((c, i) => c === expectedPalette.value[i])
  }
  const palette = appearance.value.radios
  return (
    colors.every((c) => palette.includes(c)) &&
    (new Set(palette).size < 2 || colors.every((c, i) => i === 0 || c !== colors[i - 1]))
  )
}

const detectedMode = computed((): RadiosMode | null => {
  const f = folder.value
  if (!f || f.radios.length === 0) return null
  const colors = f.radios.map((r) => r.color)
  if (colors.every((c) => c === f.color)) return 'folder'
  if (followsPalette(colors)) return 'palette'
  if (colors.every((c) => c === colors[0])) return 'custom'
  return null
})
/** « Personnalisée » choisie : le sélecteur s'affiche avant même un changement de couleur */
const customChosen = ref(false)
const radiosMode = computed(() => (customChosen.value ? 'custom' : detectedMode.value))

const commonColor = computed({
  get: () => folder.value?.radios[0]?.color ?? '#000000',
  set: (value: string) => {
    const f = folder.value
    if (f)
      colorFolderRadios(
        f,
        f.radios.map(() => value),
      )
  },
})

function chooseRadios(mode: RadiosMode) {
  const f = folder.value
  if (!f) return
  customChosen.value = mode === 'custom'
  if (mode === 'palette') colorFolderRadios(f, expectedPalette.value)
  if (mode === 'folder')
    colorFolderRadios(
      f,
      f.radios.map(() => f.color),
    )
}

type Background = 'auto' | 'custom'
const backgrounds = [
  { value: 'auto' as const, label: 'Automatique' },
  { value: 'custom' as const, label: 'Personnalisé' },
]
const background = computed({
  get: (): Background => (folder.value?.listColor === undefined ? 'auto' : 'custom'),
  set: (value: Background) => {
    const f = folder.value
    if (!f) return
    if (value === 'auto') delete f.listColor
    else f.listColor = f.color
  },
})
const listColor = computed({
  get: () => folder.value?.listColor ?? '#000000',
  set: (value: string) => {
    if (folder.value) folder.value.listColor = value
  },
})

/* ---- Suppression : choix dans la fiche, qui vaut confirmation ---- */

const deleting = ref(false)

function remove(keepFolderRadios: boolean) {
  const f = folder.value
  if (!f) return
  removeItem(library.value, f.id, { keepFolderRadios })
  notices.notify(`Dossier « ${f.name} » supprimé.`)
  emit('close')
}
</script>

<template>
  <AppDialog v-if="folder" ref="dialog" :title="folder.name" hide-close @close="emit('close')">
    <template #title>
      <form v-if="renaming" class="rename" @submit.prevent="saveName">
        <input
          v-model="draft"
          v-focus
          type="text"
          maxlength="120"
          aria-label="Nouveau nom du dossier"
          @keydown.esc.stop.prevent="renaming = false"
        />
        <button type="submit" class="icon-button" aria-label="Valider le nom" title="Valider">
          <AppIcon name="check" />
        </button>
      </form>
      <template v-else>{{ folder.name }}</template>
    </template>

    <template v-if="!renaming && !deleting" #header-actions>
      <button
        type="button"
        class="icon-button"
        aria-label="Renommer le dossier"
        title="Renommer"
        @click="startRename"
      >
        <AppIcon name="edit" />
      </button>
    </template>

    <Transition name="reveal" mode="out-in">
      <div v-if="deleting" key="delete" class="delete">
        <template v-if="count">
          <p>Supprimer le dossier « {{ folder.name }} » ?</p>
          <button type="button" class="choice" @click="remove(true)">
            <strong>Supprimer le dossier seul</strong>
            <span>Ses {{ radiosLabel }} restent dans la playlist, à sa place.</span>
          </button>
          <button type="button" class="choice danger" @click="remove(false)">
            <strong>Supprimer avec ses {{ radiosLabel }}</strong>
            <span>Le dossier et son contenu disparaissent.</span>
          </button>
        </template>
        <template v-else>
          <p>Supprimer le dossier vide « {{ folder.name }} » ?</p>
          <button type="button" class="choice danger" @click="remove(false)">
            <strong>Supprimer le dossier</strong>
          </button>
        </template>
      </div>

      <div v-else key="settings">
        <p class="where">
          {{ radiosLabel }}, dans
          <select
            v-if="library.playlists.length > 1"
            v-model="playlistId"
            aria-label="Playlist du dossier"
          >
            <option v-for="p in library.playlists" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
          <template v-else>« {{ found?.playlist.name }} »</template>
        </p>

        <label class="field">
          Description
          <textarea
            :value="folder.description ?? ''"
            rows="2"
            maxlength="1000"
            placeholder="Ajouter une description"
            @change="saveDescription"
          ></textarea>
        </label>

        <ColorSwatches v-model="color" label="Couleur du dossier" :colors="appearance.radios" />
        <div class="name-color">
          <label class="switch setting">
            <span>Couleur du nom personnalisée</span>
            <input v-model="customName" type="checkbox" role="switch" />
          </label>
          <Transition name="reveal">
            <input
              v-if="customName"
              v-model="nameColor"
              type="color"
              aria-label="Couleur du nom du dossier"
            />
          </Transition>
        </div>

        <fieldset v-if="count" class="recolor">
          <legend>Couleurs des radios du dossier</legend>
          <div class="modes">
            <button
              type="button"
              :aria-pressed="radiosMode === 'palette'"
              :title="
                appearance.radioOrder === 'random' ? 'Un nouveau tirage à chaque clic' : undefined
              "
              @click="chooseRadios('palette')"
            >
              <span class="strip">
                <i v-for="(c, i) in palettePreview" :key="i" :style="{ backgroundColor: c }"></i>
              </span>
              Palette
            </button>
            <button
              type="button"
              :aria-pressed="radiosMode === 'folder'"
              @click="chooseRadios('folder')"
            >
              <span class="strip">
                <i :style="{ backgroundColor: folder.color }"></i>
              </span>
              Comme le dossier
            </button>
            <button
              type="button"
              :aria-pressed="radiosMode === 'custom'"
              @click="chooseRadios('custom')"
            >
              <span class="strip custom"></span>
              Personnalisée
            </button>
          </div>
          <Transition name="reveal" mode="out-in">
            <ColorSwatches
              v-if="radiosMode === 'custom'"
              key="custom"
              v-model="commonColor"
              label="Couleur des radios"
              :colors="appearance.radios"
            />
            <p v-else-if="radiosMode === null" key="own" class="hint">
              Chaque radio a sa propre couleur (réglée dans sa fiche).
            </p>
          </Transition>
        </fieldset>

        <div class="list-color">
          <SegmentedChoice
            v-model="background"
            label="Fond du dossier ouvert"
            :choices="backgrounds"
          />
          <Transition name="reveal">
            <input
              v-if="background === 'custom'"
              v-model="listColor"
              type="color"
              aria-label="Couleur du fond du dossier ouvert"
            />
          </Transition>
        </div>
      </div>
    </Transition>

    <template #footer>
      <template v-if="deleting">
        <button type="button" class="text-button" @click="deleting = false">Annuler</button>
      </template>
      <template v-else>
        <button
          type="button"
          class="icon-button trash"
          aria-label="Supprimer le dossier"
          title="Supprimer le dossier"
          @click="deleting = true"
        >
          <AppIcon name="trash" />
        </button>
        <Transition name="reveal">
          <button
            v-if="changed"
            type="button"
            class="text-button"
            title="Remettre le dossier comme à l’ouverture de la fiche"
            @click="revert"
          >
            <AppIcon name="undo" /> Tout annuler
          </button>
        </Transition>
        <button type="button" class="text-button primary" autofocus @click="dialog?.close()">
          Terminé
        </button>
      </template>
    </template>
  </AppDialog>
</template>

<style scoped>
.rename {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.rename input {
  flex: 1;
  min-width: 0;
  padding: 0.3rem 0.5rem;
  border: 1px solid color-mix(in oklch, currentColor 35%, transparent);
  border-radius: 0.4rem;
  background: color-mix(in oklch, var(--page-bg) 70%, transparent);
  color: inherit;
  font: inherit;
}

.where {
  margin: 0 0 0.8rem;
}

.where select {
  max-width: 100%;
  padding: 0.3rem 0.4rem;
  border: 1px solid color-mix(in oklch, currentColor 35%, transparent);
  border-radius: 0.4rem;
  background: var(--panel-bg);
  color: inherit;
  font: inherit;
}

.name-color,
.list-color {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

.setting {
  font-size: 0.9rem;
}

.recolor {
  margin: 0.8rem 0 0.2rem;
  padding: 0;
  border: 0;
  min-width: 0;
}

.recolor legend {
  margin-bottom: 0.35rem;
  padding: 0;
  font-size: 0.9rem;
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.strip {
  display: inline-flex;
  overflow: hidden;
  border-radius: 0.25rem;
}

.strip i {
  width: 0.55rem;
  height: 1rem;
}

.strip.custom {
  width: 1rem;
  height: 1rem;
  background: conic-gradient(red, yellow, lime, cyan, blue, magenta, red);
}

.modes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.4rem;
}

.modes button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  min-height: 3.2rem;
  padding: 0.4rem 0.3rem;
  border: 2px solid color-mix(in oklch, currentColor 18%, transparent);
  border-radius: 0.55rem;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.modes button:hover {
  background: color-mix(in oklch, currentColor 12%, transparent);
}

.modes button[aria-pressed='true'] {
  border-color: var(--player-title);
  background: color-mix(in oklch, var(--player-title) 18%, transparent);
}

.modes button:focus-visible {
  outline: 2px solid var(--player-title);
  outline-offset: 2px;
}

.recolor .hint {
  margin: 0.5rem 0 0;
}

.hint {
  font-size: 0.85rem;
  opacity: 0.8;
}

.strip i:only-child {
  width: 1rem;
}

.list-color :deep(.segmented) {
  flex: 1;
}

.delete p {
  margin: 0 0 0.75rem;
}

.choice {
  display: grid;
  gap: 0.15rem;
  width: 100%;
  margin-bottom: 0.5rem;
  padding: 0.6rem 0.75rem;
  border: 1px solid color-mix(in oklch, currentColor 30%, transparent);
  border-radius: 0.55rem;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.choice span {
  font-size: 0.85rem;
  opacity: 0.8;
}

.choice:hover {
  background: color-mix(in oklch, currentColor 10%, transparent);
}

.choice.danger {
  border: 0;
  background: var(--stop-bg);
  color: var(--stop-fg);
}

.choice.danger:hover {
  filter: brightness(1.1);
}

.trash {
  margin-right: auto;
  background: var(--stop-bg);
  color: var(--stop-fg);
}

:deep(.text-button) {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
