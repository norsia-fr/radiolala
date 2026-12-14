<script setup lang="ts">
import { storeToRefs } from 'pinia'
import AppIcon from '@/components/ui/AppIcon.vue'
import { addFolder, newItemColors } from '@/domain/libraryOps'
import { useDialogsStore } from '@/stores/dialogs'
import { useLibraryStore } from '@/stores/library'
import { useUiStore } from '@/stores/ui'
import SearchSection from './SearchSection.vue'

const { activePlaylist } = storeToRefs(useLibraryStore())
const ui = useUiStore()
const dialogs = useDialogsStore()

async function newFolder() {
  const name = await dialogs.prompt({
    title: 'Nouveau dossier',
    label: 'Nom du dossier',
    confirmLabel: 'Créer',
    maxLength: 120,
  })
  if (!name) return
  const folder = addFolder(activePlaylist.value, { name, ...newItemColors(activePlaylist.value) })
  ui.closePanelIfCovering()
  ui.reveal(folder.id)
}
</script>

<template>
  <section class="add-section" aria-label="Ajouter">
    <p class="target">
      Dans « <strong>{{ activePlaylist.name }}</strong> »
    </p>
    <div class="choices">
      <button
        type="button"
        class="text-button"
        @click="ui.sheet = { kind: 'new-radio', folderId: null }"
      >
        <AppIcon name="plus" /> Radio (saisie manuelle)
      </button>
      <button type="button" class="text-button" @click="newFolder">
        <AppIcon name="folder-plus" /> Dossier
      </button>
    </div>
    <SearchSection class="search-block" />
  </section>
</template>

<style scoped>
.target {
  margin: 0 0 0.75rem;
  font-size: 0.9rem;
  opacity: 0.8;
}

.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.search-block {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid color-mix(in oklch, currentColor 20%, transparent);
}

.choices .text-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
