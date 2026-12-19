<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { nextTick, onUnmounted, provide, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { Id } from '@/domain/common'
import { locate, moveItem, shiftItem } from '@/domain/libraryOps'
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
const { reorganizing, revealId, previewed, previewId, shownPlaylist } = storeToRefs(ui)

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
  topInset: () => document.querySelector('.player-bar')?.getBoundingClientRect().bottom ?? 0,
  bottomInset: () =>
    document.querySelector('.reorganize-bar')?.getBoundingClientRect().top ?? window.innerHeight,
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

onUnmounted(() => {
  reorganizing.value = false
})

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
  <section class="library" aria-label="Liste des radios">
    <div v-if="previewed" class="preview-bar" role="status">
      <p>
        <AppIcon name="eye" /> Aperçu de « <strong>{{ previewed.name }}</strong> »
      </p>
      <button type="button" class="text-button" @click="previewId = null">
        Revenir à « {{ activePlaylist.name }} »
      </button>
    </div>
    <ul :class="{ reorganizing }">
      <template v-for="item in shownPlaylist.items" :key="item.id">
        <RadioRow v-if="item.kind === 'radio'" :radio="item" :parent-id="null" />
        <FolderBlock v-else :folder="item" />
      </template>
    </ul>
    <div v-if="shownPlaylist.items.length === 0" class="empty-playlist">
      <p>« {{ shownPlaylist.name }} » est vide.</p>
      <button type="button" class="text-button primary" @click="ui.openOptions('add')">
        <AppIcon name="plus" /> Ajouter une radio
      </button>
    </div>

    <div v-if="reorganizing" class="reorganize-bar" role="region" aria-label="Réorganisation">
      <p>
        Saisissez un élément par sa poignée <AppIcon name="grip" /> (appui long au doigt) et
        déposez-le entre deux lignes, ou sur un dossier pour l’y ranger. Au clavier : flèches haut
        et bas sur la poignée.
      </p>
      <button type="button" class="text-button primary" @click="reorganizing = false">
        Terminer
      </button>
    </div>

    <SheetHost />
  </section>
</template>

<style scoped>
.library {
  margin: 1rem auto;
  padding: 0 1rem calc(2rem + var(--bottom-inset));
  max-width: var(--content-width);
}

.library:has(.reorganize-bar) {
  padding-bottom: calc(9rem + var(--bottom-inset));
}

.preview-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
  margin-bottom: 0.75rem;
  padding: 0.4rem 0.4rem 0.4rem 0.8rem;
  border: 2px dashed var(--player-title);
  border-radius: 0.55rem;
}

.preview-bar p {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
}

.empty-playlist {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  margin: 2rem 0;
  text-align: center;
}

.empty-playlist p {
  margin: 0;
  opacity: 0.8;
}

.text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.reorganize-bar {
  position: fixed;
  inset-inline: 0;
  bottom: var(--bottom-inset);
  z-index: 12;
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 0 auto;
  padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
  max-width: var(--content-width);
  border: 1px dashed var(--player-title);
  border-bottom: 0;
  border-radius: 1rem 1rem 0 0;
  background: color-mix(in oklch, var(--player-title) 14%, var(--page-bg));
  font-size: 0.9rem;
}

:global(.bottom-buttons) .reorganize-bar {
  padding-bottom: 0.75rem;
}

.reorganize-bar p {
  flex: 1;
  margin: 0;
}
</style>
