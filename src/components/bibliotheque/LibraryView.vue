<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, provide, ref, useTemplateRef, watch } from 'vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { Id } from '@/domain/common'
import {
  addFolder,
  locate,
  moveItem,
  newItemColors,
  radioCount,
  shiftItem,
  sortPlaylist,
  type SortKey,
} from '@/domain/libraryOps'
import { useDialogsStore } from '@/stores/dialogs'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import '@/styles/library.css'
import { DND } from './dnd'
import FolderBlock from './FolderBlock.vue'
import RadioRow from './RadioRow.vue'
import SheetHost from './SheetHost.vue'
import { useDragAndDrop, type DropIndicator } from './useDragAndDrop'

const libraryStore = useLibraryStore()
const { library, activePlaylist } = storeToRefs(libraryStore)
const ui = useUiStore()
const { reorganizing, revealId } = storeToRefs(ui)
const dialogs = useDialogsStore()

const count = computed(() => radioCount(activePlaylist.value))
/** un seul élément, mais un dossier de plusieurs radios : il y a encore quelque chose à ordonner */
const hasFolderToSort = computed(() =>
  activePlaylist.value.items.some((item) => item.kind === 'folder' && item.radios.length > 1),
)

function onDrop(id: Id, { targetId, position }: DropIndicator) {
  const target = locate(library.value, targetId)
  if (!target) return
  const playlistId = target.playlist.id
  if (position === 'into') {
    moveItem(library.value, id, { playlistId, folderId: targetId, beforeId: null })
    ui.openFolders.add(targetId)
    return
  }
  const folderId = target.folder?.id ?? null
  const beforeId =
    position === 'before'
      ? targetId
      : (target.list.slice(target.index + 1).find((item) => item.id !== id)?.id ?? null)
  moveItem(library.value, id, { playlistId, folderId, beforeId })
}

const dnd = useDragAndDrop({
  onDrop,
  topInset: () => document.querySelector('.player')?.getBoundingClientRect().bottom ?? 0,
})

async function shift(id: Id, offset: -1 | 1) {
  if (!shiftItem(library.value, id, offset)) return
  await nextTick()
  document.querySelector<HTMLElement>(`[data-id="${id}"] .grip`)?.focus()
}

provide(DND, {
  dragging: dnd.dragging,
  indicator: dnd.indicator,
  onPointerDown: dnd.onPointerDown,
  shift: (id, offset) => {
    void shift(id, offset)
  },
})

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Par nom' },
  { key: 'country', label: 'Par pays' },
  { key: 'language', label: 'Par langue' },
  { key: 'genre', label: 'Par genre' },
]

const sorting = ref(false)
const sortDialog = useTemplateRef<InstanceType<typeof AppDialog>>('sortDialog')

function sort(key: SortKey) {
  sortPlaylist(activePlaylist.value, key)
  sortDialog.value?.close()
}

async function newFolder() {
  const name = await dialogs.prompt({
    title: 'Nouveau dossier',
    label: 'Nom du dossier',
    confirmLabel: 'Créer',
    maxLength: 120,
  })
  if (!name) return
  const folder = addFolder(activePlaylist.value, { name, ...newItemColors(activePlaylist.value) })
  ui.reveal(folder.id)
}

watch(revealId, async (id) => {
  if (!id) return
  await nextTick()
  const row = document.querySelector<HTMLElement>(`[data-id="${id}"]`)
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  row?.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' })
  row?.querySelector<HTMLElement>('.row-main')?.focus({ preventScroll: true })
  revealId.value = null
})
</script>

<template>
  <section class="library" aria-labelledby="library-title">
    <div class="toolbar">
      <h2 id="library-title">
        <button
          type="button"
          class="playlist-button"
          title="Gérer les playlists"
          @click="ui.sheet = { kind: 'playlists' }"
        >
          <AppIcon name="list" />
          <span class="name">{{ activePlaylist.name }}</span>
          <span class="count">{{ count }} radio{{ count > 1 ? 's' : '' }}</span>
        </button>
      </h2>
      <div class="actions">
        <template v-if="!reorganizing">
          <button
            type="button"
            class="icon-button"
            title="Ajouter une radio"
            aria-label="Ajouter une radio"
            @click="ui.sheet = { kind: 'new-radio', folderId: null }"
          >
            <AppIcon name="plus" />
          </button>
          <button
            type="button"
            class="icon-button"
            title="Ajouter un dossier"
            aria-label="Ajouter un dossier"
            @click="newFolder"
          >
            <AppIcon name="folder-plus" />
          </button>
          <button
            v-if="activePlaylist.items.length > 1 || hasFolderToSort"
            type="button"
            class="icon-button"
            title="Trier"
            aria-label="Trier"
            @click="sorting = true"
          >
            <AppIcon name="sort" />
          </button>
        </template>
        <button
          v-if="reorganizing || activePlaylist.items.length > 1 || hasFolderToSort"
          type="button"
          class="text-button"
          :class="{ primary: reorganizing }"
          :aria-pressed="reorganizing"
          @click="reorganizing = !reorganizing"
        >
          <AppIcon :name="reorganizing ? 'close' : 'move'" />
          {{ reorganizing ? 'Terminer' : 'Réorganiser' }}
        </button>
      </div>
    </div>

    <p v-if="reorganizing" class="banner">
      Saisissez une radio ou un dossier par sa poignée <AppIcon name="grip" /> (appui long au doigt)
      et déposez-le : entre deux lignes, ou sur un dossier pour l’y ranger. Au clavier : flèches
      haut et bas sur la poignée.
    </p>

    <ul :class="{ reorganizing }">
      <template v-for="item in activePlaylist.items" :key="item.id">
        <RadioRow v-if="item.kind === 'radio'" :radio="item" :parent-id="null" />
        <FolderBlock v-else :folder="item" />
      </template>
    </ul>
    <p v-if="activePlaylist.items.length === 0" class="empty-playlist">
      Cette playlist est vide. Ajoutez une radio avec le bouton +.
    </p>

    <SheetHost />
    <AppDialog v-if="sorting" ref="sortDialog" title="Trier la playlist" @close="sorting = false">
      <p class="sort-note">
        Les dossiers passent en premier, les radios de chaque dossier y sont triées. L’ordre actuel
        de « {{ activePlaylist.name }} » sera remplacé.
      </p>
      <div class="sort-choices">
        <button
          v-for="option in SORTS"
          :key="option.key"
          type="button"
          class="text-button"
          @click="sort(option.key)"
        >
          {{ option.label }}
        </button>
      </div>
    </AppDialog>
  </section>
</template>

<style scoped>
.library {
  margin: 1rem auto;
  padding: 0 1rem 2rem;
  max-width: var(--content-width);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

h2 {
  margin: 0;
  min-width: 0;
  font-size: 1.1rem;
}

.playlist-button {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  padding: 0.3rem 0.5rem;
  border: 0;
  border-radius: 0.4rem;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.playlist-button:hover {
  background: color-mix(in oklch, currentColor 12%, transparent);
}

.playlist-button .count {
  font-size: 0.85rem;
  font-weight: 400;
  opacity: 0.65;
}

.actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.actions .text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-left: 0.25rem;
}

.sort-note {
  margin: 0 0 1rem;
}

.sort-choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}

.banner {
  margin: 0 0 0.75rem;
  padding: 0.5rem 0.75rem;
  border: 1px dashed var(--player-title);
  border-radius: 0.5rem;
  background: color-mix(in oklch, var(--player-title) 12%, transparent);
  font-size: 0.9rem;
}

.empty-playlist {
  opacity: 0.7;
}
</style>
